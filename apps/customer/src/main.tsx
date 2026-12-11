import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { httpRecognitionProvider } from './services/httpRecognitionProvider'
import { setRecognitionProvider } from './services/recognitionService'

// Photo recognition is opt-in: it needs the Laravel endpoint and the Python
// model service running (see services/recognition/README.md).
if (import.meta.env.VITE_RECOGNITION_ENABLED === 'true') {
  setRecognitionProvider(httpRecognitionProvider)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
