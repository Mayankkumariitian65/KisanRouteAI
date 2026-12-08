import { useEffect, useRef } from "react";
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import Loader from "./Loader";

Chart.register(
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  Tooltip,
  Legend,
  Filler,
);

export function AnalyticsChart({
  type = "bar",
  title,
  subtitle,
  data,
  options,
  loading = false,
  empty = false,
  emptyMessage = "No records available for the selected range.",
  height = 250,
  headerAction = null,
}) {
  const canvasRef = useRef(null);
  const chartInstanceRef = useRef(null);

  useEffect(() => {
    if (loading || empty || !canvasRef.current || !data) return undefined;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ctx = canvasRef.current.getContext("2d");
    chartInstanceRef.current = new Chart(ctx, {
      type,
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: type === "doughnut" ? "bottom" : "top",
            labels: {
              boxWidth: 12,
              color: "#102018",
              font: { size: 12, family: "Inter, Segoe UI, sans-serif" },
            },
          },
          tooltip: {
            backgroundColor: "#0B1F16",
            titleColor: "#C6F36A",
            bodyColor: "#FFFFFF",
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales:
          type === "doughnut"
            ? undefined
            : {
                x: {
                  grid: { display: false },
                  ticks: { color: "#66736B", font: { size: 11 } },
                },
                y: {
                  beginAtZero: true,
                  grid: { color: "#E6EFE9" },
                  ticks: { color: "#66736B", precision: 0, font: { size: 11 } },
                },
              },
        ...options,
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [type, data, options, loading, empty]);

  return (
    <article className="kr-card" style={{ display: "flex", flexDirection: "column" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <h3 style={{ marginBottom: "0.2rem" }}>{title}</h3>
          {subtitle ? (
            <p style={{ marginBottom: 0, fontSize: "0.84rem" }}>{subtitle}</p>
          ) : null}
        </div>
        {headerAction}
      </div>

      {loading ? (
        <Loader rows={3} label={`Loading ${title}...`} />
      ) : empty ? (
        <div
          style={{
            minHeight: `${height}px`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            background: "var(--color-tint)",
            borderRadius: "var(--radius-md)",
            padding: "1.25rem",
            color: "var(--color-muted)",
            fontSize: "0.9rem",
          }}
        >
          {emptyMessage}
        </div>
      ) : (
        <div style={{ position: "relative", height: `${height}px`, width: "100%" }}>
          <canvas ref={canvasRef} aria-label={title} role="img" />
        </div>
      )}
    </article>
  );
}

export default AnalyticsChart;
