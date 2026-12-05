const Mandi = require("../models/Mandi");
const QueueActivity = require("../models/QueueActivity");
const QueueToken = require("../models/QueueToken");
const ApiError = require("../utils/ApiError");
const { emitQueueUpdate } = require("../sockets/queueSocket");
const { createNotification } = require("./notificationService");

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function formatQueueTokenNumber(mandiCode, queueDate, sequenceNumber) {
  const compactDate = queueDate.replace(/-/g, "").slice(2);
  const paddedSequence = String(sequenceNumber).padStart(3, "0");
  return `${mandiCode}-${compactDate}-${paddedSequence}`;
}

const ACTION_BY_STATUS = {
  waiting: "token_issued",
  called: "called_to_gate",
  at_gate: "gate_arrived",
  unloading: "unloading_started",
  completed: "completed",
  cancelled: "cancelled",
  no_show: "no_show",
};

async function recalculateWaitingPositions(mandiId, queueDate, avgUnloadingMinutes = 20) {
  const waitingTokens = await QueueToken.find({
    mandi: mandiId,
    queueDate,
    status: "waiting",
  }).sort({ priority: -1, sequenceNumber: 1 });

  const updates = waitingTokens.map((token, idx) => {
    const position = idx + 1;
    const estimatedWaitMinutes = idx * avgUnloadingMinutes;
    token.position = position;
    token.estimatedWaitMinutes = estimatedWaitMinutes;
    return token.save();
  });

  await Promise.all(updates);
  return waitingTokens.length;
}

async function getMandiQueueBoard(mandiId, queueDate = getTodayDateString()) {
  const mandi = await Mandi.findById(mandiId);
  if (!mandi) {
    throw new ApiError(404, "Mandi not found");
  }

  const [tokens, activities] = await Promise.all([
    QueueToken.find({
      mandi: mandiId,
      queueDate,
      status: { $in: ["waiting", "called", "at_gate", "unloading"] },
    })
      .populate("farmer", "name")
      .populate("vehicle", "registrationNumber vehicleType")
      .populate("slot", "startTime endTime label")
      .sort({ status: 1, position: 1, sequenceNumber: 1 }),
    QueueActivity.find({ mandi: mandiId })
      .populate("queueToken", "tokenNumber status")
      .populate("actor", "name role")
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  const waitingCount = tokens.filter((t) => t.status === "waiting").length;
  const activeGateTokens = tokens.filter((t) =>
    ["called", "at_gate", "unloading"].includes(t.status),
  );

  return {
    mandi,
    queueDate,
    summary: {
      waitingCount,
      activeGateCount: activeGateTokens.length,
      estimatedNextWaitMinutes: waitingCount * (mandi.avgUnloadingMinutes || 20),
    },
    tokens,
    activities,
  };
}

async function issueQueueToken(farmerId, payload, io = null) {
  const mandi = await Mandi.findById(payload.mandiId);
  if (!mandi || !mandi.isActive) {
    throw new ApiError(404, "Mandi not found or inactive");
  }

  const queueDate = payload.queueDate || getTodayDateString();

  const existingActive = await QueueToken.findOne({
    mandi: mandi._id,
    farmer: farmerId,
    queueDate,
    status: { $in: ["waiting", "called", "at_gate", "unloading"] },
  });

  if (existingActive) {
    throw new ApiError(
      409,
      `You already have an active queue token (${existingActive.tokenNumber}) at this mandi for ${queueDate}`,
    );
  }

  const lastToken = await QueueToken.findOne({
    mandi: mandi._id,
    queueDate,
  }).sort({ sequenceNumber: -1 });

  const sequenceNumber = (lastToken?.sequenceNumber || 0) + 1;
  const tokenNumber = formatQueueTokenNumber(
    mandi.code,
    queueDate,
    sequenceNumber,
  );

  const waitingAhead = await QueueToken.countDocuments({
    mandi: mandi._id,
    queueDate,
    status: "waiting",
  });

  const position = waitingAhead + 1;
  const estimatedWaitMinutes = waitingAhead * (mandi.avgUnloadingMinutes || 20);

  const token = await QueueToken.create({
    tokenNumber,
    sequenceNumber,
    mandi: mandi._id,
    farmer: farmerId,
    booking: payload.bookingId || null,
    slot: payload.slotId || null,
    vehicle: payload.vehicleId || null,
    queueDate,
    gateNumber: ((sequenceNumber - 1) % (mandi.gateCount || 1)) + 1,
    position,
    estimatedWaitMinutes,
    priority: payload.priority || (payload.slotId ? "slot_verified" : "normal"),
    status: "waiting",
  });

  await QueueActivity.create({
    mandi: mandi._id,
    queueToken: token._id,
    actor: farmerId,
    action: "token_issued",
    previousStatus: null,
    newStatus: "waiting",
    message: `Token ${token.tokenNumber} issued (Position #${position})`,
  });

  await createNotification(
    {
      userId: farmerId,
      title: `Queue Token ${token.tokenNumber} Issued`,
      message: `Your position at ${mandi.name} is #${position}. Estimated wait: ~${estimatedWaitMinutes} mins.`,
      type: "queue",
      relatedModel: "QueueToken",
      relatedId: token._id,
    },
    io,
  );

  const board = await getMandiQueueBoard(mandi._id, queueDate);
  emitQueueUpdate(io, mandi._id, board);

  return QueueToken.findById(token._id)
    .populate("mandi", "name code district")
    .populate("farmer", "name phone")
    .populate("slot", "startTime endTime label");
}

async function updateQueueTokenStatus(tokenId, actor, nextStatus, gateNumber, io = null) {
  const token = await QueueToken.findById(tokenId).populate("mandi");
  if (!token) {
    throw new ApiError(404, "Queue token not found");
  }

  if (actor.role === "farmer") {
    if (token.farmer.toString() !== actor._id.toString()) {
      throw new ApiError(403, "You can only cancel your own queue token");
    }
    if (nextStatus !== "cancelled") {
      throw new ApiError(403, "Farmers can only cancel their waiting token");
    }
    if (token.status !== "waiting") {
      throw new ApiError(400, "Only waiting queue tokens can be cancelled");
    }
  } else if (actor.role !== "admin") {
    throw new ApiError(403, "Only mandi admin can advance queue token statuses");
  } else {
    const allowedTransitions = {
      waiting: ["called", "cancelled", "no_show"],
      called: ["at_gate", "unloading", "completed", "cancelled", "no_show"],
      at_gate: ["unloading", "completed", "cancelled"],
      unloading: ["completed"],
      completed: [],
      cancelled: [],
      no_show: [],
    };
    if (!(allowedTransitions[token.status] || []).includes(nextStatus)) {
      throw new ApiError(
        400,
        `Cannot transition queue token from '${token.status}' to '${nextStatus}'`,
      );
    }
  }

  const previousStatus = token.status;
  token.status = nextStatus;

  if (gateNumber) {
    token.gateNumber = Number(gateNumber);
  }
  if (nextStatus === "called") {
    token.calledAt = new Date();
    token.position = 0;
    token.estimatedWaitMinutes = 0;
  }
  if (["completed", "cancelled", "no_show"].includes(nextStatus)) {
    token.completedAt = new Date();
    token.position = 0;
    token.estimatedWaitMinutes = 0;
  }

  await token.save();

  await QueueActivity.create({
    mandi: token.mandi._id,
    queueToken: token._id,
    actor: actor._id,
    action: ACTION_BY_STATUS[nextStatus] || "reordered",
    previousStatus,
    newStatus: nextStatus,
    message: `Token ${token.tokenNumber} moved from ${previousStatus} to ${nextStatus} (Gate ${token.gateNumber})`,
  });

  await recalculateWaitingPositions(
    token.mandi._id,
    token.queueDate,
    token.mandi.avgUnloadingMinutes || 20,
  );

  await createNotification(
    {
      userId: token.farmer,
      title: `Queue Update: ${token.tokenNumber}`,
      message:
        nextStatus === "called"
          ? `Please proceed to Gate ${token.gateNumber} at ${token.mandi.name}.`
          : `Token ${token.tokenNumber} status updated to '${nextStatus}'.`,
      type: "queue",
      relatedModel: "QueueToken",
      relatedId: token._id,
    },
    io,
  );

  const board = await getMandiQueueBoard(token.mandi._id, token.queueDate);
  emitQueueUpdate(io, token.mandi._id, board);

  return QueueToken.findById(token._id)
    .populate("mandi", "name code district")
    .populate("farmer", "name phone");
}

module.exports = {
  getTodayDateString,
  formatQueueTokenNumber,
  recalculateWaitingPositions,
  getMandiQueueBoard,
  issueQueueToken,
  updateQueueTokenStatus,
};
