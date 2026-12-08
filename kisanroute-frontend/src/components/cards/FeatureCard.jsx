export function FeatureCard({ icon: Icon, title, description, badge }) {
  return (
    <article className="kr-card kr-card--interactive" style={{ height: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
        <div className="kr-feature-icon-box" aria-hidden="true">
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
