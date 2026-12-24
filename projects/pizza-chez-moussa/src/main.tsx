import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

const el = document.getElementById('root')!
if (el.firstElementChild) hydrateRoot(el, <App />)
else createRoot(el).render(<App />)
