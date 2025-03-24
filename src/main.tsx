
// Import polyfills first
import './polyfills';

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Double-check Buffer is available globally
import { Buffer } from 'buffer';
if (typeof window !== 'undefined' && !window.Buffer) {
  console.log('Setting Buffer on window from main.tsx');
  window.Buffer = Buffer;
  window.global = window;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
