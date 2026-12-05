import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Play, Wifi, WifiOff } from "lucide-react";
import QueueCard from "../../components/cards/QueueCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { useSocket } from "../../hooks/useSocket";
import { fetchMandis } from "../../services/bookingService";
import { demoSimulateQueueStep } from "../../services/demoStore";
import {
  fetchMandiQueue,
  fetchMyQueueTokens,
  issueQueueToken,
  updateQueueTokenStatus,
} from "../../services/queueService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatDate";

export function LiveQueue() {
  const { isDemoMode } = useAuth();
  const { reload: reloadNotifications } = useNotifications();
  const [mandis, setMandis] = useState([]);
  const [selectedMandi, setSelectedMandi] = useState("");
  const [board, setBoard] = useState(null);
  const [myTokens, setMyTokens] = useState([]);
  const [priority, setPriority] = useState("normal");
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    fetchMandis({ limit: 50 })
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setMandis(list);
        if (list[0]) {
          setSelectedMandi(list[0]._id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Failed to load mandis.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const loadBoard = useCallback(async () => {
    if (!selectedMandi) return;
    setError("");
    try {
      const [queueData, myList] = await Promise.all([
        fetchMandiQueue(selectedMandi),
        fetchMyQueueTokens(),
      ]);
      setBoard(queueData);
      setMyTokens(myList || []);
    } catch (err) {
      setError(err.message || "Failed to load queue board.");
    } finally {
      setLoading(false);
    }
  }, [selectedMandi]);

  useEffect(() => {
    if (!selectedMandi) return undefined;
    let active = true;
    Promise.all([fetchMandiQueue(selectedMandi), fetchMyQueueTokens()])
      .then(([queueData, myList]) => {
        if (!active) return;
        setBoard(queueData);
        setMyTokens(myList || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load queue board.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMandi]);

  const socketHandlers = useMemo(
    () => ({
      "queue:updated": (updatedBoard) => {
        setBoard(updatedBoard);
        fetchMyQueueTokens().then(setMyTokens).catch(() => {});
      },
    }),
    [],
  );

  const { connected, lastUpdatedAt } = useSocket({
    roomEvent: "queue:join",
    roomLeaveEvent: "queue:leave",
    roomId: selectedMandi,
    onEvent: socketHandlers,
  });

  const handleIssueToken = async () => {
    if (!selectedMandi) return;
    setIssuing(true);
    setError("");
    setMessage("");
    try {
      const token = await issueQueueToken({ mandiId: selectedMandi, priority });
      setMessage(`Issued token ${token.tokenNumber} (Position #${token.position}).`);
      await loadBoard();
      await reloadNotifications();
    } catch (err) {
      setError(err.message || "Unable to issue queue token.");
    } finally {
      setIssuing(false);
    }
  };

  const handleSimulateStep = async () => {
    if (!selectedMandi || !isDemoMode) return;
    const nextBoard = demoSimulateQueueStep(selectedMandi);
    setBoard(nextBoard);
    const myList = await fetchMyQueueTokens();
    setMyTokens(myList || []);
    setMessage("Simulated next mandi gate progression step.");
  };

  const handleCancelToken = async (tokenId) => {
    setError("");
    try {
      await updateQueueTokenStatus(tokenId, { status: "cancelled" });
      setMessage("Queue token cancelled.");
      await loadBoard();
      await reloadNotifications();
    } catch (err) {
      setError(err.message || "Unable to cancel token.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Live Mandi Queue — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Live Mandi Queue</h1>
          <p style={{ margin: 0 }}>
            Real-time token board, gate assignments, and estimated unloading wait times.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {isDemoMode ? (
            <>
              <span className="kr-badge kr-badge--info">
                Demo Simulation Mode
              </span>
              <Button variant="secondary" size="sm" onClick={handleSimulateStep}>
                <Play size={14} /> Simulate Gate Step
              </Button>
            </>
          ) : (
            <span className={`kr-badge ${connected ? "kr-badge--success" : "kr-badge--warning"}`}>
              {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
              {connected ? "Live Socket Connected" : "Reconnecting..."}
            </span>
          )}
          {lastUpdatedAt ? (
            <span style={{ fontSize: "0.8rem", color: "var(--color-muted)" }}>
              Updated {formatDateTime(lastUpdatedAt)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="kr-card" style={{ marginBottom: "1.25rem" }}>
        <div className="kr-form-grid" style={{ alignItems: "end" }}>
          <div className="kr-field" style={{ marginBottom: 0 }}>
            <label className="kr-label" htmlFor="lq-mandi">Select Mandi</label>
            <select
              id="lq-mandi"
              className="kr-select"
              value={selectedMandi}
              onChange={(e) => {
                setLoading(true);
                setSelectedMandi(e.target.value);
              }}
            >
              {mandis.map((m) => (
                <option key={m._id} value={m._id}>{m.name} ({m.district})</option>
              ))}
            </select>
          </div>

          <div className="kr-field" style={{ marginBottom: 0 }}>
            <label className="kr-label" htmlFor="lq-priority">Queue Priority</label>
            <select
              id="lq-priority"
              className="kr-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="normal">Standard Produce</option>
              <option value="perishable">Perishable Vegetables / Fruit</option>
              <option value="slot_verified">Slot Verified</option>
            </select>
          </div>

          <Button onClick={handleIssueToken} loading={issuing} disabled={!selectedMandi}>
            Get Today&apos;s Queue Token
          </Button>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}
      {message ? <div className="kr-alert kr-alert--success" role="status">{message}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : (
        <>
          <div className="kr-stats-grid">
            <div className="kr-stat-card">
              <span className="kr-stat-label">Waiting Vehicles</span>
              <span className="kr-stat-value">{board?.summary?.waitingCount ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">At Gate / Unloading</span>
              <span className="kr-stat-value">{board?.summary?.activeGateCount ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Est. Wait for New Token</span>
              <span className="kr-stat-value">
                ~{board?.summary?.estimatedNextWaitMinutes ?? 0} min
              </span>
            </div>
          </div>

          {myTokens.length > 0 ? (
            <section style={{ marginBottom: "1.75rem" }}>
              <h2 style={{ fontSize: "1.2rem" }}>My Queue Tokens</h2>
              <div className="kr-grid-2">
                {myTokens.slice(0, 4).map((t) => (
                  <QueueCard
                    key={t._id}
                    token={t}
                    actions={
                      t.status === "waiting" ? (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleCancelToken(t._id)}
                        >
                          Cancel Token
                        </Button>
                      ) : null
                    }
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section className="kr-card">
            <h2 style={{ fontSize: "1.2rem" }}>Active Mandi Queue Board</h2>
            {!board?.tokens?.length ? (
              <p style={{ marginBottom: 0 }}>No vehicles currently waiting in today&apos;s queue.</p>
            ) : (
              <div className="kr-table-wrap">
                <table className="kr-table">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Farmer</th>
                      <th>Position</th>
                      <th>Gate</th>
                      <th>Est. Wait</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {board.tokens.map((tok) => (
                      <tr key={tok._id}>
                        <td><strong>{tok.tokenNumber}</strong></td>
                        <td>{tok.farmer?.name || "Farmer"}</td>
                        <td>{tok.position > 0 ? `#${tok.position}` : "Called"}</td>
                        <td>Gate {tok.gateNumber}</td>
                        <td>~{tok.estimatedWaitMinutes} min</td>
                        <td>
                          <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[tok.status] || "neutral"}`}>
                            {tok.status.replace(/_/g, " ")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </PageTransition>
  );
}

export default LiveQueue;
