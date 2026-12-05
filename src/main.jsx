import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import 'katex/dist/katex.min.css'
import './styles.css'

// The built HTML already holds a prerendered copy of the page (scripts/prerender.mjs).
// createRoot replaces it rather than hydrating, so theme and route state never mismatch.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
