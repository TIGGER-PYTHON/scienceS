import {
  Chart as ChartJS,
  LinearScale,
  CategoryScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  LinearScale,
  CategoryScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
);

ChartJS.defaults.color = '#94a3b8';
ChartJS.defaults.font.family = '"IBM Plex Sans Thai", sans-serif';
ChartJS.defaults.borderColor = 'rgba(148,178,255,0.10)';
