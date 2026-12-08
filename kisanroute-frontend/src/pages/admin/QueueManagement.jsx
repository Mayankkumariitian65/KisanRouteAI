import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchMandis } from "../../services/bookingService";
import { fetchMandiQueue, updateQueueTokenStatus } from "../../services/queueService";
import { STATUS_BADGE_MAP } from "../../utils/constants";

export function QueueManagement() {
  const [mandis, setMandis] = useState([]);
  const [selectedMandi, setSelectedMandi] = useState("");
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      const data = await fetchMandiQueue(selectedMandi);
      setBoard(data);
    } catch (err) {
      setError(err.message || "Failed to load queue board.");
    } finally {
      setLoading(false);
    }
  }, [selectedMandi]);

  useEffect(() => {
    if (!selectedMandi) return undefined;
    let active = true;
    fetchMandiQueue(selectedMandi)
      .then((data) => {
        if (active) {
          setBoard(data);
          setError("");
        }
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

  const handleTransition = async (tokenId, status) => {
    setError("");
    try {
      await updateQueueTokenStatus(tokenId, { status });
      await loadBoard();
    } catch (err) {
      setError(err.message || "Failed to update token status.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Queue Management — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Gate Queue Management</h1>
          <p style={{ margin: 0 }}>Call waiting tokens to unloading gates and mark completions.</p>
        </div>
        <select
          aria-label="Select mandi"
          className="kr-select"
          style={{ width: "auto" }}
          value={selectedMandi}
          onChange={(e) => {
            setLoading(true);
            setSelectedMandi(e.target.value);
          }}
        >
          {mandis.map((m) => (
            <option key={m._id} value={m._id}>{m.name}</option>
          ))}
        </select>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="table" rows={5} />
      ) : !board?.tokens?.length ? (
        <div className="kr-empty-state">
          <p style={{ margin: 0 }}>No active queue tokens for this mandi today.</p>
        </div>
      ) : (
        <div className="kr-table-wrap">
          <table className="kr-table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Farmer</th>
                <th>Gate</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {board.tokens.map((tok) => (
                <tr key={tok._id}>
                  <td><strong>{tok.tokenNumber}</strong></td>
                  <td>{tok.farmer?.name || "Farmer"}</td>
                  <td>Gate {tok.gateNumber}</td>
                  <td>
                    <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[tok.status] || "neutral"}`}>
                      {tok.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                      {tok.status === "waiting" ? (
                        <Button size="sm" variant="lime" onClick={() => handleTransition(tok._id, "called")}>
                          Call to Gate
                        </Button>
                      ) : null}
                      {tok.status === "called" ? (
                        <Button size="sm" variant="secondary" onClick={() => handleTransition(tok._id, "unloading")}>
                          Start Unloading
                        </Button>
                      ) : null}
                      {["called", "at_gate", "unloading"].includes(tok.status) ? (
                        <Button size="sm" onClick={() => handleTransition(tok._id, "completed")}>
                          Complete
                        </Button>
                      ) : null}
                      {tok.status === "waiting" ? (
                        <Button size="sm" variant="danger" onClick={() => handleTransition(tok._id, "no_show")}>
                          No Show
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageTransition>
  );
}

export default QueueManagement;
