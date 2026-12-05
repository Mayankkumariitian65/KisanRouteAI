export function Loader({ label = "Loading data...", rows = 3 }) {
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
