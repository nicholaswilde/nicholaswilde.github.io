import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://nicholaswilde.io',
  output: 'static',
  server: {
    host: '0.0.0.0',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
