import { renderToString } from 'react-dom/server'
import { App } from './App'

export const render = () => renderToString(<App />)
export { business } from './data/business'
export { menu } from './data/menu'
