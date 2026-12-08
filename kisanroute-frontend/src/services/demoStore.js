import rawSeed from "../utils/demoData.json";

const DEMO_DB_KEY = "kisanroute_demo_db_v1";
const DEMO_MODE_KEY = "kisanroute_demo_mode";
const DEMO_USER_ID_KEY = "kisanroute_demo_user_id";

function getIsoOffset(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function getIsoOffsetMinutes(offsetMinutes = 0) {
  return new Date(Date.now() + offsetMinutes * 60 * 1000).toISOString();
}

function buildInitialDb() {
  const now = new Date().toISOString();
  return {
    users: rawSeed.users.map((u) => ({ ...u, createdAt: now })),
    mandis: rawSeed.mandis.map((m) => ({ ...m, createdAt: now })),
    vehicles: rawSeed.vehicles.map((v) => ({ ...v, createdAt: now })),
    slots: rawSeed.slots.map((s) => ({
      ...s,
      date: getIsoOffset(s.dateOffset || 0),
    })),
    bookings: rawSeed.bookings.map((b) => ({
      ...b,
      scheduledDate: getIsoOffset(b.dateOffset || 0),
      createdAt: now,
    })),
    bulkGroups: rawSeed.bulkGroups.map((g) => ({
      ...g,
      targetDate: getIsoOffset(g.dateOffset || 0),
      createdAt: now,
    })),
    trips: rawSeed.trips.map((t) => ({
      ...t,
      etaTimestamp: getIsoOffsetMinutes(t.estimatedMinutes || 45),
      checkpoints: (t.checkpoints || []).map((cp) => ({
        ...cp,
        timestamp: getIsoOffsetMinutes(cp.offsetMinutes || 0),
      })),
      createdAt: now,
    })),
    queueTokens: rawSeed.queueTokens.map((qt) => ({
      ...qt,
      queueDate: getIsoOffset(qt.dateOffset || 0),
      createdAt: now,
    })),
    queueActivities: rawSeed.queueActivities.map((qa) => ({
      ...qa,
      createdAt: now,
    })),
    notifications: rawSeed.notifications.map((n) => ({
      ...n,
      createdAt: now,
    })),
  };
}

function readDb() {
  try {
    const raw = localStorage.getItem(DEMO_DB_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Fall through to re-seed
  }
  const initial = buildInitialDb();
  writeDb(initial);
  return initial;
}

function writeDb(db) {
  try {
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoDatabase() {
  const existing = readDb();
  const seedIds = new Set(rawSeed.users.map((u) => u._id));
  const preservedUsers = (existing.users || []).filter(
    (u) => u.isCustomRegistered || !seedIds.has(u._id),
  );
  const initial = buildInitialDb();
  initial.users = [...initial.users, ...preservedUsers];
  writeDb(initial);
  return initial;
}

export function isDemoModeActive() {
  try {
    return sessionStorage.getItem(DEMO_MODE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setDemoModeActive(enabled, userId = "") {
  try {
    if (enabled) {
      sessionStorage.setItem(DEMO_MODE_KEY, "true");
      if (userId) sessionStorage.setItem(DEMO_USER_ID_KEY, userId);
    } else {
      sessionStorage.removeItem(DEMO_MODE_KEY);
      sessionStorage.removeItem(DEMO_USER_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getDemoUserId() {
  try {
    return sessionStorage.getItem(DEMO_USER_ID_KEY) || "";
  } catch {
    return "";
  }
}

export function getDemoCredentialsList() {
  return rawSeed.demoAccounts;
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password: _pwd, ...safe } = u;
  return safe;
}

function getCurrentUserFromDb(db) {
  const id = getDemoUserId();
  return db.users.find((u) => u._id === id) || null;
}

function populateVehicle(db, v) {
  if (!v) return null;
  return {
    ...v,
    transporter: sanitizeUser(db.users.find((u) => u._id === v.transporter)) || null,
    driver: sanitizeUser(db.users.find((u) => u._id === v.driver)) || null,
  };
}

function populateBooking(db, b) {
  if (!b) return null;
  return {
    ...b,
    farmer: sanitizeUser(db.users.find((u) => u._id === b.farmer)) || null,
    mandi: db.mandis.find((m) => m._id === b.mandi) || null,
    vehicle: b.vehicle ? populateVehicle(db, db.vehicles.find((v) => v._id === b.vehicle)) : null,
    slot: b.slot ? db.slots.find((s) => s._id === b.slot) || null : null,
  };
}

function populateTrip(db, t) {
  if (!t) return null;
  const booking = db.bookings.find((b) => b._id === t.booking) || null;
  return {
    ...t,
    booking: booking ? { ...booking } : null,
    vehicle: populateVehicle(db, db.vehicles.find((v) => v._id === t.vehicle)),
    driver: sanitizeUser(db.users.find((u) => u._id === t.driver)),
    transporter: sanitizeUser(db.users.find((u) => u._id === t.transporter)),
    mandi: db.mandis.find((m) => m._id === t.mandi) || null,
  };
}

function populateQueueToken(db, qt) {
  return {
    ...qt,
    mandi: db.mandis.find((m) => m._id === qt.mandi) || null,
    farmer: sanitizeUser(db.users.find((u) => u._id === qt.farmer)) || null,
    slot: qt.slot ? db.slots.find((s) => s._id === qt.slot) || null : null,
    vehicle: qt.vehicle ? db.vehicles.find((v) => v._id === qt.vehicle) || null : null,
  };
}

function pushNotification(db, { userId, title, message, type = "system" }) {
  db.notifications.unshift({
    _id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user: userId,
    title,
    message,
    type,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

// --- Auth ---
function normalizeIdentifier(raw) {
  const trimmed = String(raw || "").trim();
  if (trimmed.includes("@")) {
    return trimmed.toLowerCase();
  }
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits || trimmed;
}

export function demoHasAccount(identifier) {
  const db = readDb();
  const idInput = normalizeIdentifier(identifier);
  return db.users.some(
    (u) => u.phone === idInput || (u.email && u.email.toLowerCase() === idInput),
  );
}

export function demoLogin({ identifier, phone, email, password }) {
  const db = readDb();
  const idInput = normalizeIdentifier(identifier || phone || email);
  const matched = db.users.find(
    (u) =>
      (u.phone === idInput || (u.email && u.email.toLowerCase() === idInput)) &&
      u.password === password,
  );
  if (!matched) {
    throw new Error("Invalid phone/email or password.");
  }
  if (!matched.isActive) {
    throw new Error("Account is deactivated.");
  }
  setDemoModeActive(true, matched._id);
  return {
    user: sanitizeUser(matched),
    token: `demo-jwt-${matched._id}`,
  };
}

export function demoRegister(payload) {
  const db = readDb();
  const cleanPhone = normalizeIdentifier(payload.phone);
  const cleanEmail = (payload.email || "").trim().toLowerCase();
  const exists = db.users.find(
    (u) =>
      u.phone === cleanPhone ||
      (cleanEmail && u.email && u.email.toLowerCase() === cleanEmail),
  );
  if (exists) {
    throw new Error("An account with this phone number or email already exists.");
  }
  const newUser = {
    _id: `usr-custom-${Date.now()}`,
    name: String(payload.name || "").trim(),
    phone: cleanPhone,
    email: cleanEmail,
    password: payload.password,
    role: ["farmer", "transporter", "driver"].includes(payload.role)
      ? payload.role
      : "farmer",
    district: payload.district || "Patna",
    village: payload.village || "",
    address: payload.address || "",
    licenseNumber: payload.licenseNumber || "",
    isActive: true,
    isVerified: true,
    isCustomRegistered: true,
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  writeDb(db);
  setDemoModeActive(true, newUser._id);
  return {
    user: sanitizeUser(newUser),
    token: `demo-jwt-${newUser._id}`,
  };
}

export function demoGetCurrentUser() {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  if (!user) throw new Error("Demo session not found.");
  return sanitizeUser(user);
}

export function demoUpdateProfile(payload) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  if (!user) throw new Error("Demo session not found.");
  Object.assign(user, {
    name: payload.name ?? user.name,
    district: payload.district ?? user.district,
    village: payload.village ?? user.village,
    address: payload.address ?? user.address,
    licenseNumber: payload.licenseNumber ?? user.licenseNumber,
  });
  writeDb(db);
  return sanitizeUser(user);
}

export function demoListDrivers() {
  const db = readDb();
  return db.users.filter((u) => u.role === "driver" && u.isActive).map(sanitizeUser);
}

// --- Mandis & Slots ---
export function demoListMandis(params = {}) {
  const db = readDb();
  const list =
    params.includeInactive === "true"
      ? db.mandis
      : db.mandis.filter((m) => m.isActive);
  return { success: true, data: list };
}

export function demoCreateMandi(payload) {
  const db = readDb();
  const mandi = {
    _id: `mnd-${Date.now()}`,
    name: payload.name,
    code: String(payload.code || "").toUpperCase(),
    district: payload.district || "Patna",
    state: "Bihar",
    address: payload.address || "",
    gateCount: Number(payload.gateCount) || 2,
    dailyCapacityTons: Number(payload.dailyCapacityTons) || 250,
    avgUnloadingMinutes: 20,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  db.mandis.push(mandi);
  writeDb(db);
  return mandi;
}

export function demoDeleteMandi(id) {
  const db = readDb();
  const mandi = db.mandis.find((m) => m._id === id);
  if (mandi) {
    mandi.isActive = false;
    writeDb(db);
  }
  return mandi;
}

export function demoListSlots(params = {}) {
  const db = readDb();
  const list = db.slots
    .filter((s) => {
      if (params.mandiId && s.mandi !== params.mandiId) return false;
      if (params.date && s.date !== params.date) return false;
      if (params.status && s.status !== params.status) return false;
      return true;
    })
    .map((s) => ({
      ...s,
      mandi: db.mandis.find((m) => m._id === s.mandi) || null,
    }));
  return list;
}

export function demoCreateSlot(payload) {
  const db = readDb();
  const slot = {
    _id: `slt-${Date.now()}`,
    mandi: payload.mandiId,
    date: payload.date,
    startTime: payload.startTime,
    endTime: payload.endTime,
    label: `${payload.startTime} - ${payload.endTime}`,
    maxCapacityBookings: Number(payload.maxCapacityBookings) || 15,
    bookedCount: 0,
    maxWeightKg: 30000,
    bookedWeightKg: 0,
    status: "open",
  };
  db.slots.push(slot);
  writeDb(db);
  return slot;
}

export function demoDeleteSlot(id) {
  const db = readDb();
  db.slots = db.slots.filter((s) => s._id !== id);
  writeDb(db);
  return { success: true };
}

// --- Vehicles ---
export function demoListVehicles(params = {}) {
  const db = readDb();
  const filtered = db.vehicles.filter((v) => {
    if (params.status && v.status !== params.status) return false;
    if (params.district && v.baseDistrict.toLowerCase() !== params.district.toLowerCase()) {
      return false;
    }
    if (params.vehicleType && v.vehicleType !== params.vehicleType) return false;
    return true;
  });
  return { success: true, data: filtered.map((v) => populateVehicle(db, v)) };
}

export function demoListMyVehicles() {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const filtered = db.vehicles.filter((v) =>
    user?.role === "admin" ? true : v.transporter === user?._id,
  );
  return { success: true, data: filtered.map((v) => populateVehicle(db, v)) };
}

export function demoCreateVehicle(payload) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const vehicle = {
    _id: `veh-${Date.now()}`,
    transporter: user._id,
    driver: payload.driverId || null,
    registrationNumber: String(payload.registrationNumber || "").toUpperCase(),
    vehicleType: payload.vehicleType,
    modelName: payload.modelName || "",
    capacityKg: Number(payload.capacityKg),
    ratePerKm: Number(payload.ratePerKm),
    baseDistrict: payload.baseDistrict || "Patna",
    status: "available",
    isVerified: true,
    createdAt: new Date().toISOString(),
  };
  db.vehicles.unshift(vehicle);
  writeDb(db);
  return populateVehicle(db, vehicle);
}

export function demoUpdateVehicle(id, payload) {
  const db = readDb();
  const vehicle = db.vehicles.find((v) => v._id === id);
  if (!vehicle) throw new Error("Vehicle not found.");
  if (payload.status !== undefined) vehicle.status = payload.status;
  if (payload.driverId !== undefined) vehicle.driver = payload.driverId || null;
  if (payload.isVerified !== undefined) vehicle.isVerified = Boolean(payload.isVerified);
  writeDb(db);
  return populateVehicle(db, vehicle);
}

// --- Bookings ---
export function demoListBookings(params = {}) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  let items = db.bookings;
  if (user?.role === "farmer") {
    items = items.filter((b) => b.farmer === user._id);
  } else if (user?.role === "transporter") {
    const ownedIds = new Set(
      db.vehicles.filter((v) => v.transporter === user._id).map((v) => v._id),
    );
    items = items.filter((b) => b.vehicle && ownedIds.has(b.vehicle));
  }
  if (params.status) {
    items = items.filter((b) => b.status === params.status);
  }
  return { success: true, data: items.map((b) => populateBooking(db, b)) };
}

export function demoCreateBooking(payload) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const mandi = db.mandis.find((m) => m._id === payload.mandiId);
  if (!mandi) throw new Error("Selected mandi not found.");

  let vehicle = null;
  if (payload.vehicleId) {
    vehicle = db.vehicles.find((v) => v._id === payload.vehicleId);
    if (!vehicle || vehicle.status !== "available") {
      throw new Error("Selected vehicle is not available.");
    }
    if (vehicle.capacityKg < Number(payload.quantityKg)) {
      throw new Error(`Vehicle capacity (${vehicle.capacityKg} kg) is less than load.`);
    }
    vehicle.status = "booked";
  }

  let slot = null;
  if (payload.slotId) {
    slot = db.slots.find((s) => s._id === payload.slotId);
    if (!slot || slot.status !== "open" || slot.bookedCount >= slot.maxCapacityBookings) {
      throw new Error("Selected delivery slot is full or closed.");
    }
    slot.bookedCount += 1;
    slot.bookedWeightKg += Number(payload.quantityKg);
    if (slot.bookedCount >= slot.maxCapacityBookings) slot.status = "full";
  }

  const distanceKm = mandi.district.toLowerCase() === payload.pickupDistrict.toLowerCase() ? 22 : 46;
  const rate = vehicle ? vehicle.ratePerKm : 22;
  const estimatedFare = Math.round(distanceKm * rate + Number(payload.quantityKg) * 0.25);
  const code = `KR-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  const booking = {
    _id: `bkg-${Date.now()}`,
    bookingCode: code,
    farmer: user._id,
    mandi: mandi._id,
    vehicle: vehicle?._id || null,
    slot: slot?._id || null,
    bookingType: "individual",
    cropType: payload.cropType,
    quantityKg: Number(payload.quantityKg),
    pickupAddress: payload.pickupAddress,
    pickupDistrict: payload.pickupDistrict,
    scheduledDate: payload.scheduledDate,
    distanceKm,
    estimatedFare,
    status: vehicle ? "confirmed" : "pending",
    notes: payload.notes || "",
    createdAt: new Date().toISOString(),
  };

  db.bookings.unshift(booking);
  pushNotification(db, {
    userId: user._id,
    title: `Booking ${code} Created`,
    message: `${booking.cropType} (${booking.quantityKg} kg) scheduled for ${mandi.name} on ${booking.scheduledDate}.`,
    type: "booking",
  });
  if (vehicle) {
    pushNotification(db, {
      userId: vehicle.transporter,
      title: `New Booking ${code}`,
      message: `${booking.cropType} (${booking.quantityKg} kg) requested for ${vehicle.registrationNumber}.`,
      type: "booking",
    });
  }
  writeDb(db);

  return {
    success: true,
    data: populateBooking(db, booking),
    etaEstimate: {
      distanceKm,
      estimatedMinutes: Math.round((distanceKm / 34) * 60) + 10,
      isEstimate: true,
    },
  };
}

export function demoUpdateBookingStatus(id, status) {
  const db = readDb();
  const booking = db.bookings.find((b) => b._id === id);
  if (!booking) throw new Error("Booking not found.");
  booking.status = status;
  if (status === "cancelled") {
    if (booking.slot) {
      const slot = db.slots.find((s) => s._id === booking.slot);
      if (slot && slot.bookedCount > 0) {
        slot.bookedCount -= 1;
        slot.status = "open";
      }
    }
    if (booking.vehicle) {
      const v = db.vehicles.find((vh) => vh._id === booking.vehicle);
      if (v && v.status === "booked") v.status = "available";
    }
  }
  pushNotification(db, {
    userId: booking.farmer,
    title: `Booking ${booking.bookingCode} Updated`,
    message: `Booking status is now '${status}'.`,
    type: "booking",
  });
  writeDb(db);
  return populateBooking(db, booking);
}

export function demoGetAiAdvice({ cropType, quantityKg, mandiId, district }) {
  const db = readDb();
  const mandi = db.mandis.find((m) => m._id === mandiId);
  const waitingCount = db.queueTokens.filter(
    (q) => q.mandi === mandiId && q.status === "waiting",
  ).length;
  const isPerishable = ["tomato", "potato", "onion", "vegetables", "litchi"].some((c) =>
    String(cropType || "").toLowerCase().includes(c),
  );
  return {
    provider: "demo_heuristic",
    isAiGenerated: false,
    recommendedSlot: isPerishable ? "06:00 - 08:00 (Early Morning)" : "09:00 - 11:30 (Morning Gate)",
    vehicleRecommendation:
      quantityKg <= 1200
        ? "Pickup Van (up to 1,250 kg)"
        : quantityKg <= 3000
          ? "Mini Truck or Tractor Trolley"
          : "Full Truck or Cooperative Bulk Pool",
    queueTip: `${waitingCount} vehicle(s) currently waiting at ${mandi?.name || "mandi"}. Attach a delivery slot to prioritize gate entry.`,
    packingTip: isPerishable
      ? `For ${cropType} from ${district}, prefer ventilated crates and early dispatch.`
      : `Pack ${cropType} in dry moisture-sealed sacks for weighbridge clearance.`,
    bulkSuggestion:
      quantityKg < 1500
        ? "Joining a district Bulk Group can share freight capacity (~20% estimated savings)."
        : "Load size is well suited for dedicated transport.",
  };
}

// --- Bulk Groups ---
export function demoListBulkGroups() {
  const db = readDb();
  const items = db.bulkGroups.map((g) => ({
    ...g,
    creator: sanitizeUser(db.users.find((u) => u._id === g.creator)),
    mandi: db.mandis.find((m) => m._id === g.mandi) || null,
    vehicle: g.vehicle ? db.vehicles.find((v) => v._id === g.vehicle) || null : null,
  }));
  return { success: true, data: items };
}

export function demoCreateBulkGroup(payload) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const weight = Number(payload.quantityKg) || 0;
  const group = {
    _id: `blk-${Date.now()}`,
    creator: user._id,
    mandi: payload.mandiId,
    pickupDistrict: payload.pickupDistrict || user.district || "Patna",
    pickupCluster: payload.pickupCluster || user.village || "",
    cropType: payload.cropType,
    targetDate: payload.targetDate,
    targetCapacityKg: Number(payload.targetCapacityKg) || 3000,
    currentWeightKg: weight,
    discountPercent: 20,
    vehicle: null,
    status: "forming",
    members: weight > 0 ? [{ _id: `mem-${Date.now()}`, farmer: user._id, weightKg: weight }] : [],
    createdAt: new Date().toISOString(),
  };
  db.bulkGroups.unshift(group);
  writeDb(db);
  return group;
}

export function demoJoinBulkGroup(id, payload) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const group = db.bulkGroups.find((g) => g._id === id);
  if (!group) throw new Error("Bulk group not found.");
  const qty = Number(payload.quantityKg);
  if (group.currentWeightKg + qty > group.targetCapacityKg * 1.1) {
    throw new Error("Load exceeds group capacity limit.");
  }
  group.members.push({
    _id: `mem-${Date.now()}`,
    farmer: user._id,
    weightKg: qty,
    pickupVillage: payload.pickupVillage || user.district,
  });
  group.currentWeightKg += qty;
  if (group.currentWeightKg >= group.targetCapacityKg * 0.75) {
    const candidate = db.vehicles.find(
      (v) => v.status === "available" && v.capacityKg >= group.currentWeightKg,
    );
    if (candidate) {
      group.vehicle = candidate._id;
      group.status = "matched";
    }
  }
  writeDb(db);
  return group;
}

// --- Queue ---
function recomputeQueuePositions(db, mandiId) {
  const mandi = db.mandis.find((m) => m._id === mandiId);
  const avgMins = mandi?.avgUnloadingMinutes || 20;
  const waiting = db.queueTokens.filter(
    (qt) => qt.mandi === mandiId && qt.status === "waiting",
  );
  waiting.forEach((qt, idx) => {
    qt.position = idx + 1;
    qt.estimatedWaitMinutes = idx * avgMins;
  });
}

export function demoGetMandiQueue(mandiId) {
  const db = readDb();
  const mandi = db.mandis.find((m) => m._id === mandiId) || null;
  const activeTokens = db.queueTokens
    .filter(
      (qt) =>
        qt.mandi === mandiId &&
        ["waiting", "called", "at_gate", "unloading"].includes(qt.status),
    )
    .map((qt) => populateQueueToken(db, qt));

  const waitingCount = activeTokens.filter((t) => t.status === "waiting").length;
  const activeGateCount = activeTokens.filter((t) =>
    ["called", "at_gate", "unloading"].includes(t.status),
  ).length;

  return {
    mandi,
    queueDate: getIsoOffset(0),
    summary: {
      waitingCount,
      activeGateCount,
      estimatedNextWaitMinutes: waitingCount * (mandi?.avgUnloadingMinutes || 20),
    },
    tokens: activeTokens,
    activities: db.queueActivities.filter((a) => a.mandi === mandiId).slice(0, 15),
  };
}

export function demoGetMyQueueTokens() {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  return db.queueTokens
    .filter((qt) => qt.farmer === user?._id)
    .map((qt) => populateQueueToken(db, qt));
}

export function demoIssueQueueToken(payload) {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const mandi = db.mandis.find((m) => m._id === payload.mandiId);
  if (!mandi) throw new Error("Mandi not found.");

  const today = getIsoOffset(0);
  const existing = db.queueTokens.find(
    (qt) =>
      qt.mandi === mandi._id &&
      qt.farmer === user._id &&
      qt.queueDate === today &&
      ["waiting", "called", "at_gate", "unloading"].includes(qt.status),
  );
  if (existing) {
    throw new Error(`You already hold active token ${existing.tokenNumber} for today.`);
  }

  const seq = db.queueTokens.filter((qt) => qt.mandi === mandi._id).length + 1;
  const tokenNumber = `${mandi.code}-DEMO-${String(seq).padStart(3, "0")}`;
  const waitingAhead = db.queueTokens.filter(
    (qt) => qt.mandi === mandi._id && qt.status === "waiting",
  ).length;

  const token = {
    _id: `qtok-${Date.now()}`,
    tokenNumber,
    sequenceNumber: seq,
    mandi: mandi._id,
    farmer: user._id,
    queueDate: today,
    gateNumber: ((seq - 1) % (mandi.gateCount || 2)) + 1,
    position: waitingAhead + 1,
    estimatedWaitMinutes: waitingAhead * (mandi.avgUnloadingMinutes || 20),
    priority: payload.priority || "normal",
    status: "waiting",
    createdAt: new Date().toISOString(),
  };

  db.queueTokens.push(token);
  db.queueActivities.unshift({
    _id: `qact-${Date.now()}`,
    mandi: mandi._id,
    queueToken: token._id,
    action: "token_issued",
    message: `Token ${token.tokenNumber} issued (Position #${token.position})`,
    createdAt: new Date().toISOString(),
  });
  pushNotification(db, {
    userId: user._id,
    title: `Queue Token ${token.tokenNumber} Issued`,
    message: `Position #${token.position} at ${mandi.name}. Est. wait ~${token.estimatedWaitMinutes} min.`,
    type: "queue",
  });
  writeDb(db);
  return populateQueueToken(db, token);
}

export function demoUpdateQueueTokenStatus(tokenId, payload) {
  const db = readDb();
  const tok = db.queueTokens.find((qt) => qt._id === tokenId);
  if (!tok) throw new Error("Queue token not found.");
  tok.status = payload.status;
  if (["called", "completed", "cancelled", "no_show"].includes(payload.status)) {
    tok.position = 0;
    tok.estimatedWaitMinutes = 0;
  }
  recomputeQueuePositions(db, tok.mandi);
  db.queueActivities.unshift({
    _id: `qact-${Date.now()}`,
    mandi: tok.mandi,
    queueToken: tok._id,
    action: payload.status,
    message: `Token ${tok.tokenNumber} updated to ${payload.status} (Gate ${tok.gateNumber})`,
    createdAt: new Date().toISOString(),
  });
  pushNotification(db, {
    userId: tok.farmer,
    title: `Queue Update: ${tok.tokenNumber}`,
    message: `Token status is now '${payload.status}' (Gate ${tok.gateNumber}).`,
    type: "queue",
  });
  writeDb(db);
  return populateQueueToken(db, tok);
}

export function demoSimulateQueueStep(mandiId) {
  const db = readDb();
  const activeAtGate = db.queueTokens.find(
    (qt) => qt.mandi === mandiId && ["called", "at_gate", "unloading"].includes(qt.status),
  );
  if (activeAtGate) {
    const nextMap = { called: "unloading", at_gate: "unloading", unloading: "completed" };
    activeAtGate.status = nextMap[activeAtGate.status] || "completed";
  } else {
    const nextWaiting = db.queueTokens.find(
      (qt) => qt.mandi === mandiId && qt.status === "waiting",
    );
    if (nextWaiting) {
      nextWaiting.status = "called";
      nextWaiting.position = 0;
      nextWaiting.estimatedWaitMinutes = 0;
    }
  }
  recomputeQueuePositions(db, mandiId);
  writeDb(db);
  return demoGetMandiQueue(mandiId);
}

// --- Trips ---
export function demoListTrips() {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  let items = db.trips;
  if (user?.role === "driver") {
    items = items.filter((t) => t.driver === user._id);
  } else if (user?.role === "transporter") {
    items = items.filter((t) => t.transporter === user._id);
  } else if (user?.role === "farmer") {
    const myBookingIds = new Set(
      db.bookings.filter((b) => b.farmer === user._id).map((b) => b._id),
    );
    items = items.filter((t) => myBookingIds.has(t.booking));
  }
  return { success: true, data: items.map((t) => populateTrip(db, t)) };
}

export function demoGetTripById(id) {
  const db = readDb();
  const trip = db.trips.find((t) => t._id === id);
  if (!trip) throw new Error("Trip not found.");
  return {
    success: true,
    data: populateTrip(db, trip),
    etaEstimate: {
      distanceKm: trip.distanceKm,
      estimatedMinutes: trip.estimatedMinutes,
      isEstimate: true,
    },
  };
}

export function demoCreateTrip(payload) {
  const db = readDb();
  const booking = db.bookings.find((b) => b._id === payload.bookingId);
  if (!booking) throw new Error("Booking not found.");
  const vehicle = db.vehicles.find((v) => v._id === (payload.vehicleId || booking.vehicle));
  const driver = db.users.find((u) => u._id === payload.driverId);
  const mandi = db.mandis.find((m) => m._id === booking.mandi);
  if (!vehicle || !driver || !mandi) throw new Error("Invalid vehicle, driver, or mandi.");

  const trip = {
    _id: `trp-${Date.now()}`,
    tripCode: `TRP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
    booking: booking._id,
    vehicle: vehicle._id,
    driver: driver._id,
    transporter: vehicle.transporter,
    mandi: mandi._id,
    originAddress: `${booking.pickupAddress}, ${booking.pickupDistrict}`,
    destinationAddress: `${mandi.name}, ${mandi.district}`,
    distanceKm: booking.distanceKm || 24,
    estimatedMinutes: 45,
    etaTimestamp: getIsoOffsetMinutes(45),
    status: "assigned",
    currentCoordinates: { lat: 25.565, lng: 84.881 },
    checkpoints: [
      {
        label: "TRIP ASSIGNED",
        status: "assigned",
        timestamp: new Date().toISOString(),
        note: `Assigned ${vehicle.registrationNumber}`,
      },
    ],
    createdAt: new Date().toISOString(),
  };

  booking.vehicle = vehicle._id;
  booking.status = "assigned";
  vehicle.driver = driver._id;
  vehicle.status = "booked";
  db.trips.unshift(trip);
  pushNotification(db, {
    userId: booking.farmer,
    title: `Driver Assigned (${trip.tripCode})`,
    message: `${driver.name} (${vehicle.registrationNumber}) assigned to ${booking.bookingCode}.`,
    type: "trip",
  });
  writeDb(db);
  return { success: true, data: populateTrip(db, trip) };
}

export function demoUpdateTripStatus(id, payload) {
  const db = readDb();
  const trip = db.trips.find((t) => t._id === id);
  if (!trip) throw new Error("Trip not found.");
  trip.status = payload.status;
  trip.checkpoints.push({
    label: payload.status.replace(/_/g, " ").toUpperCase(),
    status: payload.status,
    timestamp: new Date().toISOString(),
    note: payload.note || "",
  });
  const booking = db.bookings.find((b) => b._id === trip.booking);
  if (booking) {
    if (["loaded", "in_transit"].includes(payload.status)) booking.status = "in_transit";
    if (payload.status === "arrived_mandi") booking.status = "arrived";
    if (payload.status === "completed") booking.status = "completed";
  }
  const vehicle = db.vehicles.find((v) => v._id === trip.vehicle);
  if (vehicle) {
    if (["loaded", "in_transit"].includes(payload.status)) vehicle.status = "in_transit";
    if (["completed", "cancelled"].includes(payload.status)) vehicle.status = "available";
  }
  writeDb(db);
  return populateTrip(db, trip);
}

export function demoUpdateTripLocation(id, coords) {
  const db = readDb();
  const trip = db.trips.find((t) => t._id === id);
  if (!trip) throw new Error("Trip not found.");
  trip.currentCoordinates = {
    lat: Number(coords.lat),
    lng: Number(coords.lng),
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return trip.currentCoordinates;
}

export function demoSimulateTripProgress(tripId) {
  const db = readDb();
  const trip = db.trips.find((t) => t._id === tripId);
  if (!trip) return null;
  const mandi = db.mandis.find((m) => m._id === trip.mandi);
  const targetLat = mandi?.coordinates?.lat || 25.611;
  const targetLng = mandi?.coordinates?.lng || 85.167;
  const curLat = trip.currentCoordinates?.lat || 25.565;
  const curLng = trip.currentCoordinates?.lng || 84.881;

  trip.currentCoordinates = {
    lat: Number((curLat + (targetLat - curLat) * 0.35).toFixed(4)),
    lng: Number((curLng + (targetLng - curLng) * 0.35).toFixed(4)),
    updatedAt: new Date().toISOString(),
  };
  trip.estimatedMinutes = Math.max(8, (trip.estimatedMinutes || 30) - 9);
  trip.etaTimestamp = getIsoOffsetMinutes(trip.estimatedMinutes);
  trip.checkpoints.push({
    label: "ROUTE PROGRESS (DEMO)",
    status: trip.status,
    timestamp: new Date().toISOString(),
    note: `Simulated movement toward ${mandi?.name || "mandi"}`,
  });
  writeDb(db);
  return populateTrip(db, trip);
}

// --- Notifications ---
export function demoListNotifications() {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  const items = db.notifications.filter((n) => n.user === user?._id);
  const unreadCount = items.filter((n) => !n.isRead).length;
  return { success: true, data: items, unreadCount };
}

export function demoMarkNotificationRead(id) {
  const db = readDb();
  const item = db.notifications.find((n) => n._id === id);
  if (item) {
    item.isRead = true;
    item.readAt = new Date().toISOString();
    writeDb(db);
  }
  return item;
}

export function demoMarkAllNotificationsRead() {
  const db = readDb();
  const user = getCurrentUserFromDb(db);
  db.notifications.forEach((n) => {
    if (n.user === user?._id) {
      n.isRead = true;
      n.readAt = new Date().toISOString();
    }
  });
  writeDb(db);
  return { updatedCount: 1 };
}

// --- Admin ---
export function demoGetAdminAnalytics(params = {}) {
  const db = readDb();
  const range = ["7d", "30d", "1y"].includes(params.range) ? params.range : "30d";
  const days = range === "1y" ? 365 : range === "30d" ? 30 : 7;
  const startCutoff = getIsoOffset(-days);

  const users = { farmer: 0, transporter: 0, driver: 0, admin: 0 };
  db.users.forEach((u) => {
    users[u.role] = (users[u.role] || 0) + 1;
  });

  const bookings = {};
  const trendMap = {};
  const mandiMap = {};
  let quantityKg = 0;
  let estimatedFare = 0;

  db.bookings.forEach((b) => {
    bookings[b.status] = (bookings[b.status] || 0) + 1;
    if (b.status !== "cancelled") {
      quantityKg += Number(b.quantityKg || 0);
      estimatedFare += Number(b.estimatedFare || 0);
    }
    if (!b.scheduledDate || b.scheduledDate >= startCutoff) {
      const periodKey = range === "1y" ? (b.scheduledDate || "").slice(0, 7) : b.scheduledDate;
      if (periodKey) {
        trendMap[periodKey] = trendMap[periodKey] || { period: periodKey, bookings: 0, quantityKg: 0 };
        trendMap[periodKey].bookings += 1;
        trendMap[periodKey].quantityKg += Number(b.quantityKg || 0);
      }
      const mId = b.mandi;
      if (mId) {
        const mandiDoc = db.mandis.find((m) => m._id === mId);
        mandiMap[mId] = mandiMap[mId] || {
          mandiId: mId,
          mandiName: mandiDoc?.name || "Mandi",
          bookings: 0,
          completed: 0,
          quantityKg: 0,
        };
        mandiMap[mId].bookings += 1;
        if (b.status === "completed") mandiMap[mId].completed += 1;
        mandiMap[mId].quantityKg += Number(b.quantityKg || 0);
      }
    }
  });

  const vehicleByStatus = {};
  db.vehicles.forEach((v) => {
    vehicleByStatus[v.status] = (vehicleByStatus[v.status] || 0) + 1;
  });

  const transporterMap = {};
  db.trips.forEach((t) => {
    const tid = t.transporter;
    if (!tid) return;
    const tUser = db.users.find((u) => u._id === tid);
    transporterMap[tid] = transporterMap[tid] || {
      transporterId: tid,
      name: tUser?.name || "Transporter",
      totalTrips: 0,
      completedTrips: 0,
    };
    transporterMap[tid].totalTrips += 1;
    if (t.status === "completed") transporterMap[tid].completedTrips += 1;
  });

  const queueByStatusMap = {};
  db.queueTokens.forEach((qt) => {
    if (!queueByStatusMap[qt.status]) {
      queueByStatusMap[qt.status] = { _id: qt.status, count: 0, totalWait: 0 };
    }
    queueByStatusMap[qt.status].count += 1;
    queueByStatusMap[qt.status].totalWait += Number(qt.estimatedWaitMinutes || 0);
  });

  const queueByStatus = Object.values(queueByStatusMap).map((item) => ({
    _id: item._id,
    count: item.count,
    avgWaitMinutes: item.count > 0 ? Math.round(item.totalWait / item.count) : 0,
  }));

  return {
    range,
    users,
    bookings,
    mandis: { active: db.mandis.filter((m) => m.isActive).length },
    vehicles: {
      total: db.vehicles.length,
      available: db.vehicles.filter((v) => v.status === "available").length,
      byStatus: vehicleByStatus,
    },
    queue: { todayTokens: db.queueTokens.length, byStatus: queueByStatus },
    trips: {
      active: db.trips.filter((t) => !["completed", "cancelled"].includes(t.status)).length,
    },
    bulkGroups: {
      active: db.bulkGroups.filter((g) => ["forming", "matched"].includes(g.status)).length,
    },
    totals: { quantityKg, estimatedFare },
    bookingTrends: Object.values(trendMap).sort((a, b) => a.period.localeCompare(b.period)),
    mandiPerformance: Object.values(mandiMap).sort((a, b) => b.bookings - a.bookings),
    transporterPerformance: Object.values(transporterMap).sort((a, b) => b.totalTrips - a.totalTrips),
    recentActivities: db.queueActivities.slice(0, 10).map((qa) => ({
      ...qa,
      mandi: db.mandis.find((m) => m._id === qa.mandi) || null,
    })),
  };
}

export function demoListAdminUsers(params = {}) {
  const db = readDb();
  const items = db.users
    .filter((u) => (params.role ? u.role === params.role : true))
    .map(sanitizeUser);
  return { success: true, data: items };
}

export function demoUpdateAdminUserStatus(id, payload) {
  const db = readDb();
  const user = db.users.find((u) => u._id === id);
  if (!user) throw new Error("User not found.");
  if (payload.isActive !== undefined) user.isActive = Boolean(payload.isActive);
  writeDb(db);
  return sanitizeUser(user);
}
