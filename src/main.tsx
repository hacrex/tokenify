
/**
 * CRITICAL: Import buffer polyfill and set it up immediately
 */
import { Buffer } from 'buffer';
import process from 'process';
import * as util from 'util';

// Initialize globals immediately, before any other imports
if (typeof window !== 'undefined') {
  // Buffer polyfill
  window.Buffer = Buffer;
  window.global = window;
  
  // Process polyfill
  window.process = process;
  
  // Util polyfill
  window.util = util;
  
  console.log('Buffer initialized in main.tsx (before imports):', Boolean(window.Buffer));
}

// Import polyfills next
import './polyfills';

// Double-check Buffer setup
if (typeof window !== 'undefined') {
  console.log('Reinforcing Buffer from main.tsx (after polyfills):', Boolean(window.Buffer));
  window.Buffer = window.Buffer || Buffer;
  window.global = window.global || window;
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
