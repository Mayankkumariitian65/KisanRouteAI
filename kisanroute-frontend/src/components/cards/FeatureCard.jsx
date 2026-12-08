export function FeatureCard({
  icon: Icon,
  title,
  description,
  badge,
  image,
  imageAlt,
  imagePosition = "center",
}) {
  return (
    <article
      className="kr-card kr-card--interactive"
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      {image ? (
        <div className="kr-card-media" style={{ height: "152px", marginBottom: "1rem" }}>
          <img
            src={image}
            alt={imageAlt || title}
            style={{ objectPosition: imagePosition }}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.parentElement.style.display = "none";
            }}
          />
        </div>
      ) : null}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
        <div className="kr-feature-icon-box" aria-hidden="true">
          {Icon ? <Icon size={22} /> : null}
        </div>
        {badge ? <span className="kr-badge kr-badge--lime">{badge}</span> : null}
      </div>
      <h3>{title}</h3>
      <p style={{ marginBottom: 0, fontSize: "0.92rem", flex: 1 }}>{description}</p>
    </article>
  );
}

export default FeatureCard;
