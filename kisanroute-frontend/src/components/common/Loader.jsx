export function Loader({ label = "Loading data...", rows = 3, variant = "list" }) {
  if (variant === "dashboard") {
    return (
      <div role="status" aria-live="polite" style={{ display: "grid", gap: "1.5rem" }}>
        <span className="sr-only">{label}</span>
        <div className="kr-stats-grid">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="kr-skeleton" style={{ height: "102px", borderRadius: "var(--radius-lg)" }} />
          ))}
        </div>
        <div className="kr-grid-2">
          <div className="kr-skeleton" style={{ height: "250px", borderRadius: "var(--radius-lg)" }} />
          <div className="kr-skeleton" style={{ height: "250px", borderRadius: "var(--radius-lg)" }} />
        </div>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div role="status" aria-live="polite" className="kr-grid-3">
        <span className="sr-only">{label}</span>
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="kr-skeleton" style={{ height: "168px", borderRadius: "var(--radius-lg)" }} />
        ))}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-md)",
          background: "var(--color-white)",
          padding: "1rem",
          display: "grid",
          gap: "0.75rem",
        }}
      >
        <span className="sr-only">{label}</span>
        <div className="kr-skeleton" style={{ height: "38px", width: "100%" }} />
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="kr-skeleton" style={{ height: "44px", width: "100%" }} />
        ))}
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" style={{ display: "grid", gap: "0.85rem" }}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="kr-skeleton"
          style={{ height: idx === 0 ? "42px" : "74px", width: "100%" }}
        />
      ))}
    </div>
  );
}

export default Loader;
