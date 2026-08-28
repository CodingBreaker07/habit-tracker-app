import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

// Suppress benign Vite HMR websocket connection errors in sandboxed environments
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const errorMsg = String(event.reason?.message || event.reason || '');
    if (
      errorMsg.includes('WebSocket') ||
      errorMsg.includes('ws') ||
      errorMsg.includes('vite') ||
      errorMsg.includes('closed without opened')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });

  window.addEventListener('error', (event) => {
    const errorMsg = String(event.message || '');
    if (
      errorMsg.includes('WebSocket') ||
      errorMsg.includes('ws') ||
      errorMsg.includes('vite') ||
      errorMsg.includes('closed without opened')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);

