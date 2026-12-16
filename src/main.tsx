import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import '../index.css';

async function registerServiceWorkerSafely() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  const swUrl = import.meta.env.DEV ? '/dev-sw.js?dev-sw' : '/sw.js';
  try {
    const response = await fetch(swUrl, {
      method: 'GET',
      redirect: 'manual',
      credentials: 'omit',
    });

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const isDirectJs =
      response.ok &&
      !response.redirected &&
      response.type !== 'opaqueredirect' &&
      contentType.includes('javascript');

    if (!isDirectJs) {
      return;
    }

    registerSW({
      immediate: true,
      onRegisterError() {
        // Suppress registration errors in sandboxed/proxy preview frames
      },
    });
  } catch {
    // Skip service worker registration when blocked by proxy/iframe constraints
  }
}

void registerServiceWorkerSafely();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
