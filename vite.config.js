import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('three') || id.includes('@react-three')) return 'three';
            if (id.includes('chart.js') || id.includes('react-chartjs-2')) return 'charts';
            if (id.includes('mathjs')) return 'mathjs';
            if (id.includes('matter-js')) return 'matter';
            if (id.includes('katex')) return 'katex';
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) return 'vendor';
          }
          if (id.includes('/data/lessons/biology')) return 'lessons-bio';
          if (id.includes('/data/lessons/chemistry')) return 'lessons-chem';
          if (id.includes('/data/lessons/physics')) return 'lessons-phys';
          if (id.includes('/data/questions/')) return 'question-bank';
          if (id.includes('/components/diagrams/')) return 'diagrams';
          return undefined;
        },
      },
    },
  },
});
