import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App'
import { ThemeLanguageProvider } from './context/ThemeLanguageContext'

// Clear only deprecated legacy regional mock keys (never wipe user-created tests, results, or student DB)
try {
  const legacyStorageKeys = [
    'edunex_client_regional_sessions',
    'edunex_client_available_exams',
    'edunex_client_all_ministry_results',
    'edunex_live_regional_sessions'
  ];
  legacyStorageKeys.forEach((key) => localStorage.removeItem(key));
} catch {}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeLanguageProvider>
      <App />
    </ThemeLanguageProvider>
  </StrictMode>,
)
