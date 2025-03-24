
// Import polyfills first - this is critical
import './polyfills';

// Add explicit Buffer import and setup
import { Buffer } from 'buffer';
if (typeof window !== 'undefined') {
  console.log('Setting Buffer from main.tsx - start of app');
  window.Buffer = Buffer;
  window.global = window;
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
