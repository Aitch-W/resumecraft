import './polyfills'
import { installFonts } from './fonts'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { unstableSetRender } from 'antd-mobile'
import App from './App.tsx'
import './index.css'

installFonts()

unstableSetRender((node, container) => {
  const root = createRoot(container)
  root.render(node)
  return async () => root.unmount()
})

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    let reloading = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // A different worker now controls us (fresh install or update). Reload once so the
      // network-first shell fetch runs under the new SW; guard prevents a reload loop.
      if (reloading) return
      reloading = true
      window.location.reload()
    })
    navigator.serviceWorker.register('/sw.js').then(registration => {
      const skip = () => registration.waiting?.postMessage({ type: 'SKIP_WAITING' })
      // A worker left waiting from a previous visit: activate it now.
      skip()
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed') skip()
        })
      })
    }).catch(() => {})
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
