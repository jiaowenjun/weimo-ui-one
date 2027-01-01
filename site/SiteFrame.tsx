import { createRoot } from 'react-dom/client'
import './preview.css'

const sample = new URLSearchParams(location.search).has('mini')
  ? import('./examples/mini-site')
  : import('./examples/site-shell')

void sample.then(({ default: Example }) =>
  createRoot(document.getElementById('root')!).render(<Example />),
)
