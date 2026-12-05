export function FeatureCard({ icon: Icon, title, description, badge }) {
  return (
    <article className="kr-card kr-card--interactive">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            background: "var(--color-tint)",
            color: "var(--color-primary)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-hidden="true"
        >
          {Icon ? <Icon size={22} /> : null}
        </div>
        {badge ? <span className="kr-badge kr-badge--lime">{badge}</span> : null}
      </div>
      <h3>{title}</h3>
      <p style={{ marginBottom: 0, fontSize: "0.94rem" }}>{description}</p>
    </article>
  );
}

export default FeatureCard;
