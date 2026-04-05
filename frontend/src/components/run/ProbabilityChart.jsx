import React, { useEffect, useRef, useState } from 'react';

const WIDEST = 720;
const NARROWEST = 280;
const HEIGHT = 320;
const PLOT = { left: 56, top: 20, bottom: 268 };
const GRID = [0, 0.25, 0.5, 0.75, 1];

// the two data colors read on a light and on a dark page
const SERIES = '#0072B2';
const THRESHOLD = '#D55E00';

function dotRadius(total) {
  if (total <= 60) return 4;
  if (total <= 600) return 2.5;

  return 1.5;
}

const ProbabilityChart = ({ values, lines, threshold, yLabel }) => {
  const [hover, setHover] = useState(null);
  const [width, setWidth] = useState(WIDEST);
  const figure = useRef(null);

  // drawn at the width of its box, so labels keep their size
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.min(Math.max(entry.contentRect.width, NARROWEST), WIDEST));
    });
    observer.observe(figure.current);

    return () => observer.disconnect();
  }, []);

  const total = values.length;
  const inset = 12;
  const right = width - 16;
  const span = right - PLOT.left - 2 * inset;

  const x = (index) => PLOT.left + inset + (total === 1 ? span / 2 : (index / (total - 1)) * span);
  const y = (value) => PLOT.bottom - value * (PLOT.bottom - PLOT.top);

  // one path of zero length strokes draws every dot
  const dots = values.map((value, i) => `M${x(i).toFixed(1)} ${y(value).toFixed(1)}h0`).join('');
  const radius = dotRadius(total);

  const ticks = [...new Set(GRID.map((share) => Math.round(share * (total - 1))))];
  const above = values.filter((value) => value >= threshold).length;
  const labelBelow = threshold > 0.9;

  const handleMove = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * width;
    const share = total === 1 ? 0 : (at - PLOT.left - inset) / span;
    const index = Math.round(share * (total - 1));

    setHover(Math.min(Math.max(index, 0), total - 1));
  };

  return (
    <figure ref={figure}>
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`${yLabel} for each of ${total} windows. ${above} are at or above the threshold of ${threshold}.`}
        fill="currentColor"
        fontSize="14"
        onPointerMove={handleMove}
        onPointerLeave={() => setHover(null)}
      >
        {GRID.map((value) => (
          <g key={value}>
            <line
              x1={PLOT.left}
              x2={right}
              y1={y(value)}
              y2={y(value)}
              stroke="currentColor"
              strokeOpacity={value === 0 ? 0.7 : 0.15}
            />
            <text x={PLOT.left - 8} y={y(value) + 4} textAnchor="end">
              {value.toFixed(2)}
            </text>
          </g>
        ))}

        {ticks.map((index) => (
          <text key={index} x={x(index)} y={PLOT.bottom + 18} textAnchor="middle">
            {(index + 1).toLocaleString('en-US')}
          </text>
        ))}

        <text x={(PLOT.left + right) / 2} y={HEIGHT - 8} textAnchor="middle">
          Window, in the order of the file
        </text>
        <text
          transform={`translate(14 ${(PLOT.top + PLOT.bottom) / 2}) rotate(-90)`}
          textAnchor="middle"
        >
          {yLabel}
        </text>

        <path d={dots} stroke={SERIES} strokeWidth={2 * radius} strokeLinecap="round" fill="none" />

        <line
          x1={PLOT.left}
          x2={right}
          y1={y(threshold)}
          y2={y(threshold)}
          stroke={THRESHOLD}
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />
        <text
          x={right}
          y={y(threshold) + (labelBelow ? 16 : -6)}
          textAnchor="end"
          fontWeight="bold"
          stroke="Canvas"
          strokeWidth="3"
          paintOrder="stroke"
        >
          threshold {threshold}
        </text>

        {hover !== null && (
          <g>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PLOT.top}
              y2={PLOT.bottom}
              stroke="currentColor"
              strokeOpacity="0.7"
            />
            <circle
              cx={x(hover)}
              cy={y(values[hover])}
              r={radius + 3}
              fill={SERIES}
              stroke="Canvas"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      <figcaption>
        {hover === null
          ? 'Each dot is one window. Point at the chart to read one, or open the table.'
          : `Window ${(hover + 1).toLocaleString('en-US')}, line ${lines[hover].toLocaleString('en-US')} of the file: ${values[hover].toFixed(4)}`}
      </figcaption>
    </figure>
  );
};

export default ProbabilityChart;
