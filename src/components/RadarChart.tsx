import React from 'react';
import { AXES, AxisKey } from '../data/rankings';

interface RadarChartProps {
  scores: Record<AxisKey, number | null>;
}

export const RadarChart: React.FC<RadarChartProps> = ({ scores }) => {
  const width = 330;
  const height = 296;
  const cx = width / 2;
  const cy = height / 2 + 4;
  const maxR = 84;
  const levels = [0.25, 0.5, 0.75, 1];

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const dataPoints = AXES.map((ax, i) => {
    const raw = scores[ax.key];
    const val = raw === null ? 0.08 : Math.max(0.06, raw / 100);
    return getPoint(i, val);
  });

  const dataPath =
    dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    ' Z';

  const summary = AXES.map((a) => `${a.label}${scores[a.key] === null ? 'データ不足' : `${scores[a.key]}%`}`).join('、');

  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <svg
        role="img"
        aria-label={`5大界隈シンクロ・レーダー：${summary}`}
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        style={{ maxWidth: 320 }}
      >
        <title>{`5大界隈シンクロ・レーダー：${summary}`}</title>

        {/* Grid polygons */}
        {levels.map((lv) => {
          const pts = AXES.map((_, i) => getPoint(i, lv))
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ');
          return (
            <polygon
              key={lv}
              points={pts}
              fill={lv === 1 ? 'var(--surface-soft)' : 'none'}
              stroke="var(--ink)"
              strokeWidth={lv === 1 ? 2 : 1}
              strokeDasharray={lv === 1 ? undefined : '3 3'}
              strokeOpacity={lv === 1 ? 0.72 : 0.28}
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
              stroke="var(--ink)"
              strokeWidth={1.2}
              strokeOpacity={0.28}
            />
          );
        })}

        {/* Data polygon */}
        <path
          d={dataPath}
          fill="rgba(74, 222, 170, 0.58)"
          stroke="var(--ink)"
          strokeWidth={3}
          strokeLinejoin="round"
        />

        {/* Vertex dots */}
        {dataPoints.map((p, i) => {
          const isMissing = scores[AXES[i].key] === null;
          return (
            <circle
              key={AXES[i].key}
              cx={p.x}
              cy={p.y}
              r={isMissing ? 3.5 : 5}
              fill={isMissing ? '#94A3B8' : AXES[i].color}
              stroke="var(--ink)"
              strokeWidth={2}
            />
          );
        })}

        {/* High-contrast Labels (Auto-adapts to Light & Dark mode!) */}
        {AXES.map((ax, i) => {
          const lp = getPoint(i, 1.38);
          const score = scores[ax.key];
          const isMissing = score === null;
          return (
            <g key={ax.key} transform={`translate(${lp.x}, ${lp.y})`}>
              <text
                textAnchor="middle"
                dominantBaseline="middle"
                y={-8}
                fontSize={12.5}
                fontWeight={900}
                fill="var(--ink)"
              >
                {ax.emoji} {ax.shortLabel}
              </text>
              <g transform="translate(0, 10)">
                <rect
                  x={isMissing ? -30 : -24}
                  y={-10}
                  width={isMissing ? 60 : 48}
                  height={19}
                  rx={9.5}
                  fill={isMissing ? '#475569' : '#121A18'}
                  stroke="rgba(110, 231, 183, 0.45)"
                  strokeWidth={1}
                />
                {!isMissing && <circle cx={-14} cy={0} r={3.5} fill={ax.color} />}
                <text
                  x={isMissing ? 0 : 4}
                  y={1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={isMissing ? 9.5 : 11}
                  fontWeight={800}
                  fontFamily={isMissing ? 'var(--font-sans)' : 'JetBrains Mono, monospace'}
                  fill="#FFFFFF"
                >
                  {isMissing ? '未出題' : `${score}%`}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
