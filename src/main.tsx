import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const base = new URL(import.meta.env.BASE_URL, window.location.href);

      const registration = await navigator.serviceWorker.register(
        new URL('sw.js', base).href,
        {
          scope: base.pathname,
          updateViaCache: 'none'
        }
      );

      registration.update().catch(console.warn);

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(console.warn);
        }
      });

      console.log('PWA Service Worker registered');
    } catch (error) {
      console.error('Service Worker registration failed', error);
    }
  });
}