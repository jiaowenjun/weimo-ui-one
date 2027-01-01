import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  appType: 'mpa',
  publicDir: false,
  plugins: [
    react(),
    {
      // Keep docs/theme-preview.html usable directly from a checkout as well as via Vite.
      name: 'theme-preview',
      transformIndexHtml: {
        order: 'pre',
        handler(html, context) {
          if (!context.filename.endsWith('/theme-preview.html')) return html
          return html.replace(
            '<script src="theme-preview.js" defer>',
            '<script type="module" src="./theme-preview.js">',
          )
        },
      },
    },
  ],
  build: {
    rolldownOptions: { input: ['index.html', 'docs/theme-preview.html'] },
  },
})
