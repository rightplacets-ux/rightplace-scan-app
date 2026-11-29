import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { initSeedData } from './data/seed';
import { AuthProvider } from './hooks/useAuth';
import { initializeLanguageDocument } from './hooks/useLanguage';

initializeLanguageDocument();

// Initialize rich demo data into localStorage on first launch so every
// feature works immediately without any backend configured.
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
