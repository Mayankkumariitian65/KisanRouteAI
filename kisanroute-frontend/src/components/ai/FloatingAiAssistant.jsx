import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import {
  ROLE_SUGGESTED_QUESTIONS,
  fetchAiStatus,
  sendAiChat,
} from "../../services/aiService";

export function FloatingAiAssistant() {
  const { user } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  const role = user?.role || "farmer";
  const assistantPagePath = `/${role}/assistant`;
  const suggested = aiStatus?.suggestedQuestions || ROLE_SUGGESTED_QUESTIONS[role] || [];

  useEffect(() => {
    if (!open || aiStatus) return undefined;
    let active = true;
    fetchAiStatus(role)
      .then((info) => {
        if (active) setAiStatus(info);
      })
      .catch(() => {
        // Silent; chat submission handles actionable errors
      });
    return () => {
      active = false;
    };
  }, [open, aiStatus, role]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open && endRef.current) {
      endRef.current.scrollIntoView({ behavior: shouldReduceMotion ? "auto" : "smooth" });
    }
  }, [messages, sending, open, shouldReduceMotion]);

  const handleSend = async (promptText) => {
    const clean = (promptText ?? input).trim();
    if (!clean || sending) return;

    setError("");
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-u`, sender: "user", text: clean },
    ]);
    if (!promptText) setInput("");
    setSending(true);

    try {
      const response = await sendAiChat({ message: clean, role });
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          sender: "assistant",
          data: response,
        },
      ]);
    } catch (err) {
      setError(err.message || "Unable to reach KisanRoute AI Assistant.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="kr-ai-fab-wrap">
      <AnimatePresence>
        {open ? (
          <motion.section
            role="dialog"
            aria-label="KisanRoute AI Assistant"
            className="kr-ai-drawer"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="kr-ai-drawer-head">
              <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                <span className="kr-brand-mark" style={{ background: "var(--color-primary)" }} aria-hidden="true">
                  <Bot size={17} />
                </span>
                <div>
                  <strong style={{ display: "block", fontSize: "0.95rem", color: "var(--color-white)" }}>
                    KisanRoute AI Assistant
                  </strong>
                  <span style={{ fontSize: "0.73rem", color: "var(--color-lime)", textTransform: "capitalize" }}>
                    {role} Mode • {aiStatus?.geminiConfigured ? "Gemini Active" : "Grounded ETA Engine"}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    className="kr-btn kr-btn--ghost kr-btn--sm"
                    style={{ color: "rgba(255,255,255,0.8)", padding: "0.35rem" }}
                    aria-label="Clear conversation"
                    title="Clear conversation"
                  >
                    <Trash2 size={15} />
                  </button>
                ) : null}
                <Link
                  to={assistantPagePath}
                  onClick={() => setOpen(false)}
                  className="kr-btn kr-btn--ghost kr-btn--sm"
                  style={{ color: "var(--color-lime)", padding: "0.35rem" }}
                  aria-label="Open full AI console"
                  title="Open full AI & Smart ETA console"
                >
                  <ArrowUpRight size={17} />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="kr-btn kr-btn--ghost kr-btn--sm"
                  style={{ color: "var(--color-white)", padding: "0.35rem" }}
                  aria-label="Close AI assistant"
                >
                  <X size={18} />
                </button>
              </div>
            </header>

            <div className="kr-ai-drawer-body">
              {messages.length === 0 ? (
                <div className="kr-ai-welcome">
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--color-primary)", fontWeight: 700, fontSize: "0.86rem", marginBottom: "0.35rem" }}>
                    <Sparkles size={15} aria-hidden="true" />
                    Smart ETA &amp; Operational Insights
                  </div>
                  <p style={{ fontSize: "0.85rem", marginBottom: "0.75rem" }}>
                    Ask questions grounded in your authorized KisanRoute bookings, trips, fleet vehicles, and mandi queue records.
                  </p>
                  {aiStatus && !aiStatus.geminiConfigured ? (
                    <div className="kr-alert kr-alert--info" style={{ fontSize: "0.78rem", padding: "0.55rem 0.7rem", marginBottom: "0.75rem" }}>
                      <span>{aiStatus.message}</span>
                    </div>
                  ) : null}
                  <div className="kr-ai-chips">
                    {suggested.map((q) => (
                      <button
                        key={q}
                        type="button"
                        className="kr-ai-chip"
                        onClick={() => handleSend(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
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
                        <p style={{ margin: 0, whiteSpace: "pre-line", fontSize: "0.87rem", color: "var(--color-text)" }}>
                          {m.data.reply}
                        </p>
                        {m.data.etaSummary?.hasActiveRecord ? (
                          <div className="kr-ai-inline-pill">
                            ETA: ~{m.data.etaSummary.totalEstimatedMinutes ?? 0}m • Queue wait ~{m.data.etaSummary.queueWaitMinutes ?? 0}m
                          </div>
                        ) : null}
                        {m.data.suggestions?.length ? (
                          <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1rem", fontSize: "0.79rem", color: "var(--color-muted)" }}>
                            {m.data.suggestions.slice(0, 2).map((s, idx) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        ) : null}
                        {m.data.aiNotice ? (
                          <span style={{ display: "block", marginTop: "0.45rem", fontSize: "0.72rem", color: "var(--color-muted)" }}>
                            {m.data.aiNotice}
                          </span>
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
                  <div ref={endRef} />
                </div>
              )}

              {error ? (
                <div className="kr-alert kr-alert--error" style={{ marginTop: "0.65rem", fontSize: "0.82rem" }} role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}
            </div>

            <form
              className="kr-ai-drawer-foot"
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
            >
              <input
                type="text"
                className="kr-input"
                aria-label="Ask KisanRoute AI Assistant"
                placeholder={`Ask as ${role}...`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={600}
              />
              <button
                type="submit"
                className="kr-btn kr-btn--primary kr-btn--sm"
                disabled={!input.trim() || sending}
                aria-label="Send message"
              >
                <Send size={15} />
              </button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>

      <motion.button
        type="button"
        className="kr-ai-fab"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Close KisanRoute AI Assistant" : "Open KisanRoute AI Assistant"}
        whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.02 }}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
      >
        <Sparkles size={18} aria-hidden="true" />
        <span>Ask KisanRoute AI</span>
      </motion.button>
    </div>
  );
}

export default FloatingAiAssistant;
