import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { AlertCircle, Bot, RefreshCw, Send, Sparkles } from "lucide-react";
import SmartEtaCard from "../../components/ai/SmartEtaCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import {
  ROLE_SUGGESTED_QUESTIONS,
  fetchAiStatus,
  fetchSmartEta,
  sendAiChat,
} from "../../services/aiService";

export function AiAssistant() {
  const { user } = useAuth();
  const role = user?.role || "farmer";
  const [aiStatus, setAiStatus] = useState(null);
  const [etaContext, setEtaContext] = useState(null);
  const [loadingContext, setLoadingContext] = useState(true);
  const [contextError, setContextError] = useState("");

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");

  const loadContext = async () => {
    setLoadingContext(true);
    setContextError("");
    try {
      const [statusData, etaData] = await Promise.all([
        fetchAiStatus(role),
        fetchSmartEta({ role }),
      ]);
      setAiStatus(statusData);
      setEtaContext(etaData);
    } catch (err) {
      setContextError(err.message || "Failed to load AI and Smart ETA context.");
    } finally {
      setLoadingContext(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetchAiStatus(role), fetchSmartEta({ role })])
      .then(([statusData, etaData]) => {
        if (!active) return;
        setAiStatus(statusData);
        setEtaContext(etaData);
        setContextError("");
      })
      .catch((err) => {
        if (active) setContextError(err.message || "Failed to load AI and Smart ETA context.");
      })
      .finally(() => {
        if (active) setLoadingContext(false);
      });
    return () => {
      active = false;
    };
  }, [role]);

  const handleAsk = async (promptText) => {
    const clean = (promptText ?? input).trim();
    if (!clean || sending) return;

    setChatError("");
    setMessages((prev) => [...prev, { id: `${Date.now()}-u`, sender: "user", text: clean }]);
    if (!promptText) setInput("");
    setSending(true);

    try {
      const result = await sendAiChat({
        message: clean,
        role,
        tripId: etaContext?.focusTripId || undefined,
        bookingId: etaContext?.focusBookingId || undefined,
      });
      setMessages((prev) => [...prev, { id: `${Date.now()}-a`, sender: "assistant", data: result }]);
    } catch (err) {
      setChatError(err.message || "AI assistant request failed.");
    } finally {
      setSending(false);
    }
  };

  const suggested = aiStatus?.suggestedQuestions || ROLE_SUGGESTED_QUESTIONS[role] || [];

  return (
    <PageTransition>
      <Helmet>
        <title>AI &amp; Smart ETA Assistant — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem", display: "flex", alignItems: "center", gap: "0.55rem" }}>
            <Sparkles size={22} color="var(--color-primary)" aria-hidden="true" />
            AI &amp; Smart ETA Assistant
          </h1>
          <p style={{ margin: 0 }}>
            Role-grounded logistics insights powered by verified KisanRoute operational records and Google Gemini.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
          <span className={`kr-badge ${aiStatus?.geminiConfigured ? "kr-badge--success" : "kr-badge--info"}`}>
            {aiStatus?.geminiConfigured ? "Gemini Connected" : "Grounded ETA Active"}
          </span>
          <Button variant="secondary" size="sm" onClick={loadContext} disabled={loadingContext}>
            <RefreshCw size={14} aria-hidden="true" /> Refresh Data
          </Button>
        </div>
      </div>

      {contextError ? (
        <div className="kr-alert kr-alert--error" role="alert">
          <AlertCircle size={17} aria-hidden="true" />
          <span>{contextError}</span>
        </div>
      ) : null}

      {aiStatus && !aiStatus.geminiConfigured ? (
        <div className="kr-alert kr-alert--info" style={{ marginBottom: "1.25rem" }}>
          <span>{aiStatus.message}</span>
        </div>
      ) : null}

      <div className="kr-ai-workspace-grid">
        <div style={{ display: "grid", gap: "1.25rem", alignContent: "start" }}>
          {loadingContext ? (
            <Loader rows={4} />
          ) : etaContext ? (
            <SmartEtaCard
              etaContext={etaContext}
              onAskAi={() =>
                handleAsk("Give me a detailed ETA, delay check, and next step recommendation.")
              }
            />
          ) : (
            <div className="kr-empty-state">
              <p style={{ margin: 0 }}>Smart ETA summary is unavailable right now.</p>
            </div>
          )}

          <div className="kr-card">
            <h3 style={{ fontSize: "1rem", marginBottom: "0.65rem" }}>Suggested {role} Prompts</h3>
            <div className="kr-ai-chips">
              {suggested.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="kr-ai-chip"
                  onClick={() => handleAsk(q)}
                  disabled={sending}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="kr-card kr-ai-chat-card" aria-label="AI Chat Workspace">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: "0.85rem", borderBottom: "1px solid var(--color-border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Bot size={18} color="var(--color-primary)" aria-hidden="true" />
              <strong style={{ color: "var(--color-forest)" }}>Interactive Logistics Chat</strong>
            </div>
            {messages.length > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => setMessages([])}>
                Clear
              </Button>
            ) : null}
          </div>

          <div className="kr-ai-chat-scroll">
            {messages.length === 0 ? (
              <div className="kr-empty-state" style={{ margin: "1rem 0" }}>
                <Sparkles size={26} color="var(--color-primary)" aria-hidden="true" />
                <p style={{ margin: 0, maxWidth: "380px", fontSize: "0.9rem" }}>
                  Ask a question or click any suggested prompt to analyze your active bookings, trips, fleet vehicles, or mandi queue bottlenecks.
                </p>
              </div>
            ) : (
              <div className="kr-ai-thread">
                {messages.map((m) =>
                  m.sender === "user" ? (
                    <div key={m.id} className="kr-ai-msg-user">
                      {m.text}
                    </div>
                  ) : (
                    <div key={m.id} className="kr-ai-msg-bot">
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.4rem" }}>
                        <span className={`kr-badge ${m.data.isAiGenerated ? "kr-badge--success" : "kr-badge--neutral"}`} style={{ fontSize: "0.68rem" }}>
                          {m.data.isAiGenerated ? `Gemini (${m.data.model})` : "Grounded Fallback"}
                        </span>
                      </div>
                      <p style={{ margin: 0, whiteSpace: "pre-line", fontSize: "0.91rem", color: "var(--color-text)" }}>
                        {m.data.reply}
                      </p>
                      {m.data.queueInsights ? (
                        <p style={{ margin: "0.5rem 0 0", fontSize: "0.83rem", color: "var(--color-muted)" }}>
                          <strong>Queue Insight:</strong> {m.data.queueInsights}
                        </p>
                      ) : null}
                      {m.data.suggestions?.length ? (
                        <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.1rem", fontSize: "0.83rem", color: "var(--color-muted)" }}>
                          {m.data.suggestions.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      ) : null}
                      {m.data.aiNotice ? (
                        <div style={{ marginTop: "0.5rem", fontSize: "0.76rem", color: "var(--color-muted)" }}>
                          {m.data.aiNotice}
                        </div>
                      ) : null}
                    </div>
                  ),
                )}
                {sending ? (
                  <div className="kr-ai-msg-bot" aria-label="AI Assistant typing">
                    <span className="kr-typing-dots">
                      <span />
                      <span />
                      <span />
                    </span>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {chatError ? (
            <div className="kr-alert kr-alert--error" style={{ marginTop: "0.75rem" }} role="alert">
              {chatError}
            </div>
          ) : null}

          <form
            style={{ display: "flex", gap: "0.6rem", marginTop: "0.85rem", paddingTop: "0.85rem", borderTop: "1px solid var(--color-border)" }}
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
          >
            <input
              type="text"
              className="kr-input"
              aria-label="Ask AI Assistant"
              placeholder={`Ask a question for your ${role} workflow...`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={600}
            />
            <Button type="submit" disabled={!input.trim() || sending} loading={sending}>
              <Send size={15} /> Send
            </Button>
          </form>
        </section>
      </div>
    </PageTransition>
  );
}

export default AiAssistant;
