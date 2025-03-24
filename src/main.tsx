
/**
 * CRITICAL: Import buffer and process polyfills and set them up immediately
 */
import { Buffer } from 'buffer';
import process from 'process';
import * as util from 'util';

// Initialize globals immediately, before any other imports
if (typeof window !== 'undefined') {
  // Process polyfill must be initialized first
  window.process = process;
  console.log('Process initialized in main.tsx:', Boolean(window.process));
  
  // Buffer polyfill
  window.Buffer = Buffer;
  window.global = window;
  
  // Util polyfill
  window.util = util;
  
  console.log('Buffer initialized in main.tsx (before imports):', Boolean(window.Buffer));
}

// Import polyfills next
import './polyfills';

// Double-check polyfill setup
if (typeof window !== 'undefined') {
  console.log('Reinforcing polyfills from main.tsx (after polyfills)');
  
  // Ensure process is available
  if (!window.process) {
    console.warn('Process not defined after polyfills, reinstalling');
    window.process = process;
  }
  
  // Ensure Buffer is available
  window.Buffer = window.Buffer || Buffer;
  window.global = window.global || window;
  
  // Make sure libraries use our customUtil with the fixed inherits function
  if (window.customUtil) {
    console.log('Using customUtil with fixed inherits function');
    // We can't modify window.util directly, but we can try to intercept its usage
  }
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
