import React from 'react';
import { StageHours } from '../types/sdlc';

interface SparkChartProps {
  labels: string[];
  series: Array<{
    name: string;
    color: string;
    values: number[];
    unit?: string;
  }>;
  height?: number;
}

export const MultiLineTrendChart: React.FC<SparkChartProps> = ({
  labels,
  series,
  height = 200,
}) => {
  const width = 560;
  const padL = 36;
  const padR = 16;
  const padT = 14;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const allVals = series.flatMap((s) => s.values);
  const rawMax = Math.max(...allVals, 10);
  const maxVal = Math.ceil(rawMax * 1.12);
  const minVal = 0;

  const xFor = (i: number) =>
    labels.length <= 1 ? padL + innerW / 2 : padL + (i / (labels.length - 1)) * innerW;
  const yFor = (v: number) =>
    padT + innerH - ((v - minVal) / Math.max(1, maxVal - minVal)) * innerH;

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Trend line chart"
      >
        {gridTicks.map((t) => {
          const y = padT + innerH * (1 - t);
          const val = Math.round(minVal + (maxVal - minVal) * t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#6b788e">
                {val}
              </text>
            </g>
          );
        })}

        {labels.map((lbl, i) => {
          if (labels.length > 10 && i % 2 !== 0 && i !== labels.length - 1) return null;
          return (
            <text
              key={lbl + i}
              x={xFor(i)}
              y={height - 8}
              textAnchor="middle"
              fontSize="10"
              fill="#6b788e"
            >
              {lbl}
            </text>
          );
        })}

        {series.map((s) => {
          const pts = s.values.map((v, i) => `${xFor(i).toFixed(1)},${yFor(v).toFixed(1)}`).join(' ');
          return (
            <g key={s.name}>
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pts}
              />
              {s.values.map((v, i) => (
                <circle
                  key={i}
                  cx={xFor(i)}
                  cy={yFor(v)}
                  r="3.2"
                  fill="#fff"
                  stroke={s.color}
                  strokeWidth="2"
                >
                  <title>{`${s.name} (${labels[i]}): ${v}${s.unit ?? ''}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 6 }}>
        {series.map((s) => (
          <div
            key={s.name}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#425066' }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: s.color,
                display: 'inline-block',
              }}
            />
            <span>{s.name}</span>
            <strong style={{ color: '#131d2e' }}>
              {s.values[s.values.length - 1]}
              {s.unit ?? ''}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
};

interface HandoffWaterfallProps {
  stageHours: StageHours;
}

export const HandoffWaterfallChart: React.FC<HandoffWaterfallProps> = ({ stageHours }) => {
  const stages = [
    { label: 'Backlog Queue', hours: stageHours.backlog, unit: 'Product/Intake', color: '#94a3b8' },
    { label: 'Delivery Eng (Dev)', hours: stageHours.deliveryEng, unit: 'Delivery Unit', color: '#0e7c7b' },
    { label: 'Code Review Wait', hours: stageHours.codeReview, unit: 'Delivery Unit', color: '#2563eb' },
    { label: 'Testing / QA Dwell', hours: stageHours.testingQa, unit: 'Testing Unit', color: '#a8640b' },
    { label: 'Release Gate', hours: stageHours.releaseGate, unit: 'Platform / Ops', color: '#6d28d9' },
    { label: 'Ops Deploy & Verify', hours: stageHours.opsDeploy, unit: 'Operations Unit', color: '#1f7a4c' },
  ];

  const total = stages.reduce((s, st) => s + st.hours, 0);
  const maxStage = Math.max(...stages.map((s) => s.hours), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {stages.map((st) => {
        const pctOfTotal = total > 0 ? Math.round((st.hours / total) * 100) : 0;
        const barW = Math.max(4, Math.round((st.hours / maxStage) * 100));
        return (
          <div key={st.label} style={{ display: 'grid', gridTemplateColumns: '155px 1fr 90px', gap: 10, alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#131d2e' }}>{st.label}</div>
              <div style={{ fontSize: 10.5, color: '#6b788e' }}>{st.unit}</div>
            </div>
            <div className="bar-track" style={{ height: 12 }}>
              <div
                className="bar-fill"
                style={{ width: `${barW}%`, background: st.color }}
                title={`${st.label}: ${st.hours}h (${pctOfTotal}%)`}
              />
            </div>
            <div style={{ textAlign: 'right', fontSize: 12, fontWeight: 700 }}>
              {st.hours}h <span style={{ fontWeight: 500, color: '#6b788e' }}>({pctOfTotal}%)</span>
            </div>
          </div>
        );
      })}
      <div
        style={{
          marginTop: 4,
          paddingTop: 8,
          borderTop: '1px solid #dbe1ea',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12.5,
          fontWeight: 700,
        }}
      >
        <span>Total Ticket-to-Prod Elapsed Time (incl. Backlog)</span>
        <span>{total.toFixed(1)} hrs</span>
      </div>
    </div>
  );
};

interface HorizontalBarGroupProps {
  items: Array<{
    label: string;
    value: number;
    max?: number;
    color: string;
    suffix?: string;
    sublabel?: string;
  }>;
}

export const HorizontalBarGroup: React.FC<HorizontalBarGroupProps> = ({ items }) => {
  const maxVal = Math.max(...items.map((i) => i.max ?? i.value), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      {items.map((item) => {
        const w = Math.min(100, Math.max(3, Math.round((item.value / (item.max ?? maxVal)) * 100)));
        return (
          <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ fontWeight: 600, color: '#131d2e' }}>
                {item.label}{' '}
                {item.sublabel && (
                  <span style={{ fontWeight: 400, color: '#6b788e', fontSize: 11 }}>
                    · {item.sublabel}
                  </span>
                )}
              </span>
              <strong style={{ color: '#131d2e' }}>
                {item.value}
                {item.suffix ?? ''}
              </strong>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${w}%`, background: item.color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
