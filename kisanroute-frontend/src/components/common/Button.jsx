export function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  className = "",
  ...rest
}) {
  const sizeClass = size === "sm" ? "kr-btn--sm" : "";
  const classes = `kr-btn kr-btn--${variant} ${sizeClass} ${className}`.trim();

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="kr-spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export default Button;
