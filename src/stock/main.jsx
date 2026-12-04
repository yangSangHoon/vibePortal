import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import StockApp from './StockApp.jsx'
import './stock.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StockApp />
  </StrictMode>,
)
