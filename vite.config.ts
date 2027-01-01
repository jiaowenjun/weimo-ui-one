import catalog from './registry.json' with { type: 'json' }
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const pages = ['guide', ...catalog.items.map((item) => 'components/' + item.name)]

export default defineConfig({
  appType: 'mpa',
  publicDir: false,
  plugins: [
    react(),
    {
      name: 'docs-pages',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const path = req.url?.split('?')[0]
          if (pages.some((page) => path === '/' + page || path === '/' + page + '/'))
            req.url = '/index.html'
          if (path?.startsWith('/r/')) req.url = '/dist' + req.url
          next()
        })
      },
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const index = bundle['index.html']
          if (index?.type !== 'asset') this.error('文档站缺少首页')
          for (const page of pages) {
            // Static hosts serve the directory; Vite also resolves extensionless paths to .html.
            for (const fileName of [page + '/index.html', page + '.html']) {
              this.emitFile({ type: 'asset', fileName, source: index.source })
            }
          }
        },
      },
    },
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
    rolldownOptions: {
      input: [
        'index.html',
        'docs/theme-preview.html',
        ...(catalog.items.some((item) => item.name === 'site-shell') ? ['site/preview.html'] : []),
      ],
    },
  },
})
