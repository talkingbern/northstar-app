import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { inject } from '@vercel/analytics';
import { isAndroidApp, startWidget } from './widget';
import { startReminders } from './reminders';

if (isAndroidApp()) { startWidget(); startReminders(); } else inject();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
