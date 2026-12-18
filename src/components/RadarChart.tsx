import React from 'react';
import { AXES, AxisKey } from '../data/rankings';

interface RadarChartProps {
  scores: Record<AxisKey, number>;
}

export const RadarChart: React.FC<RadarChartProps> = ({ scores }) => {
  const size = 270;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 86;
  const levels = [0.25, 0.5, 0.75, 1];

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const dataPoints = AXES.map((ax, i) => {
    const val = Math.max(12, scores[ax.key] ?? 0) / 100;
    return getPoint(i, val);
  });

  const dataPath =
    dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: 280, overflow: 'visible' }}>
        {/* Grid polygons */}
        {levels.map((lv) => {
          const pts = AXES.map((_, i) => getPoint(i, lv))
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ');
          return (
            <polygon
              key={lv}
              points={pts}
              fill={lv === 1 ? '#FFFDF5' : 'none'}
              stroke="#141414"
              strokeWidth={lv === 1 ? 2 : 1}
              strokeDasharray={lv === 1 ? undefined : '3 3'}
              strokeOpacity={lv === 1 ? 0.9 : 0.28}
            />
          );
        })}

        {/* Axis lines */}
        {AXES.map((ax, i) => {
          const end = getPoint(i, 1);
          return (
            <line
              key={ax.key}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              stroke="#141414"
              strokeWidth={1.2}
              strokeOpacity={0.3}
            />
          );
        })}

        {/* Data polygon */}
        <path
          d={dataPath}
          fill="rgba(200, 255, 46, 0.72)"
          stroke="#141414"
          strokeWidth={3}
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {dataPoints.map((p, i) => (
          <circle
            key={AXES[i].key}
            cx={p.x}
            cy={p.y}
            r={5}
            fill={AXES[i].color}
            stroke="#141414"
            strokeWidth={2}
          />
        ))}

        {/* Labels */}
        {AXES.map((ax, i) => {
          const lp = getPoint(i, 1.32);
          const score = scores[ax.key] ?? 0;
          return (
            <g key={ax.key} transform={`translate(${lp.x}, ${lp.y})`}>
              <text
                textAnchor="middle"
                dominantBaseline="middle"
                y={-6}
                fontSize={12}
                fontWeight={900}
                fill="#141414"
              >
                {ax.emoji} {ax.shortLabel}
              </text>
              <text
                textAnchor="middle"
                dominantBaseline="middle"
                y={10}
                fontSize={11}
                fontWeight={800}
                fontFamily="JetBrains Mono, monospace"
                fill={ax.color}
              >
                {score}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
