import './chartSetup.js';
import { Scatter } from 'react-chartjs-2';

/**
 * Numeric x/y line chart (Chart.js scatter with lines).
 *   <LineChart
 *     datasets={[{ label: 'y(t)', data: [{x:0,y:0}, ...], color: '#22d3ee' }]}
 *     xLabel="t (s)" yLabel="y (m)" height={220}
 *     xMin={0} xMax={10} yMin={0} yMax={50}   // optional fixed axes
 *   />
 */
export default function LineChart({ datasets, xLabel, yLabel, height = 220, xMin, xMax, yMin, yMax, animate = false, showPoints = false }) {
  const data = {
    datasets: datasets.map((d) => ({
      label: d.label,
      data: d.data,
      showLine: true,
      borderColor: d.color || '#22d3ee',
      backgroundColor: d.fill ? `${d.color || '#22d3ee'}22` : d.color || '#22d3ee',
      fill: !!d.fill,
      borderWidth: d.width || 2,
      borderDash: d.dashed ? [6, 4] : undefined,
      pointRadius: d.points ?? (showPoints ? 3 : 0),
      pointBackgroundColor: d.color || '#22d3ee',
      tension: d.tension ?? 0,
    })),
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: animate ? undefined : false,
    parsing: false,
    plugins: {
      legend: { display: datasets.length > 1, labels: { boxWidth: 12, usePointStyle: true } },
      tooltip: {
        callbacks: { label: (ctx) => `${ctx.dataset.label}: (${fmt(ctx.parsed.x)}, ${fmt(ctx.parsed.y)})` },
      },
    },
    scales: {
      x: { type: 'linear', min: xMin, max: xMax, title: { display: !!xLabel, text: xLabel } },
      y: { type: 'linear', min: yMin, max: yMax, title: { display: !!yLabel, text: yLabel } },
    },
  };
  return (
    <div style={{ height }} className="w-full">
      <Scatter data={data} options={options} />
    </div>
  );
}

function fmt(v) {
  if (v == null || Number.isNaN(v)) return '-';
  return Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0) ? v.toExponential(2) : v.toFixed(2);
}
