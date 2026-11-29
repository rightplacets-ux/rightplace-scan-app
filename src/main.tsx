import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { initSeedData } from './data/seed';
import { AuthProvider } from './hooks/useAuth';
import { initializeLanguageDocument } from './hooks/useLanguage';

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  void navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
    console.error('Unable to register the app service worker.', error);
  });
}

initializeLanguageDocument();
if (document.readyState === 'complete') {
  registerServiceWorker();
} else {
  window.addEventListener('load', registerServiceWorker, { once: true });
}

// Initialize local cache records on first launch; authentication still requires Supabase.
initSeedData();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
