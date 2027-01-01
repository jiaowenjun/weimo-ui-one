import { createRoot } from 'react-dom/client'
import './preview.css'
import { Example as SiteShell } from './examples/site-shell'

createRoot(document.getElementById('root')!).render(<SiteShell />)
