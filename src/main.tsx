
/**
 * CRITICAL: Import buffer polyfill and set it up immediately
 */
import { Buffer } from 'buffer';

if (typeof window !== 'undefined') {
  console.log('Setting Buffer globally from main.tsx - BEFORE ANY IMPORTS');
  window.Buffer = Buffer;
  window.global = window;
}

// Then import polyfills - this is critical
import './polyfills';

// Reinforce Buffer setup
if (typeof window !== 'undefined') {
  console.log('Reinforcing Buffer from main.tsx - after polyfills');
  window.Buffer = window.Buffer || Buffer;
  window.global = window.global || window;
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Triple-check Buffer is available globally
if (typeof window !== 'undefined' && !window.Buffer) {
  console.error('Buffer still not available after imports! Adding it again.');
  window.Buffer = Buffer;
  window.global = window;
}

// Log Buffer status before rendering
console.log('Buffer status before render:', {
  bufferExists: typeof window !== 'undefined' ? Boolean(window.Buffer) : false,
  globalExists: typeof window !== 'undefined' ? Boolean(window.global) : false
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

