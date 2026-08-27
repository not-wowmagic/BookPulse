import { memo } from "react";

/**
 * SparkLine — Tiny inline SVG sparkline for 7-day score history.
 * Takes an array of numbers and renders a smooth bezier path.
 * Signal Red stroke for upward trends, muted for flat/down.
 */
const SparkLine = memo(function SparkLine({ data = [], width = 64, height = 22 }) {
  if (!data || data.length < 2) return null;

  const padding = 2;
  const graphW = width - padding * 2;
  const graphH = height - padding * 2;
  const maxVal = Math.max(...data);
  const minVal = Math.min(...data);
  const range = maxVal - minVal || 1;

  const points = data.map((val, i) => ({
    x: padding + (i / (data.length - 1)) * graphW,
    y: padding + graphH - ((val - minVal) / range) * graphH,
  }));

  // Build smooth bezier path
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx = (prev.x + curr.x) / 2;
    d += ` C ${cpx},${prev.y} ${cpx},${curr.y} ${curr.x},${curr.y}`;
  }

  // Trend direction
  const isUp = data[data.length - 1] > data[0];
  const isFlat = Math.abs(data[data.length - 1] - data[0]) <= 2;
  const strokeColor = isFlat
    ? "rgba(255,255,255,0.15)"
    : isUp
    ? "#E63B2E"
    : "rgba(255,255,255,0.3)";

  const lastPoint = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className="sparkline-svg"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {isUp && (
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="2"
          fill="#E63B2E"
        />
      )}
    </svg>
  );
});

export default SparkLine;
