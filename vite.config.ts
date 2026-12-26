import { defineConfig } from 'vite';

export default defineConfig({
  build: { rolldownOptions: { input: ['index.html', 'mapa.html', 'partida.html', 'prototipo.html'] } },
});
