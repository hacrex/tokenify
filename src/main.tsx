
/**
 * Initialize Node.js globals immediately before anything else
 */
// Create a process polyfill first before any imports
(function() {
  if (typeof window !== 'undefined') {
    // Include this file directly to set up the global process before anything else
    try {
      if (!window.process) {
        window.process = { env: {} } as any;
      }
      window.global = window; 
      console.log('Process initialized in main.tsx (before imports):', Boolean(window.process));
    } catch (err) {
      console.error('Failed to initialize process:', err);
    }
  }
})();

/**
 * Now import and set up Buffer
 */
import { Buffer } from 'buffer';
import process from 'process';
import * as util from 'util';

// Initialize rest of globals after imports
(function() {
  if (typeof window !== 'undefined') {
    // Ensure process is fully initialized
    window.process = process;
    console.log('Process fully initialized in main.tsx:', Boolean(window.process));
    
    // Buffer polyfill
    window.Buffer = Buffer;
    window.global = window;
    
    // Util polyfill
    window.util = util;
    
    console.log('Buffer initialized in main.tsx:', Boolean(window.Buffer));
  }
})();

// Import polyfills next
import './polyfills';

// Double-check polyfill setup
(function() {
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
    }
  }
})();

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Make sure React is globally available in the window object
if (typeof window !== 'undefined') {
  window.React = React;
}

// Use createRoot instead of ReactDOM.render
const rootElement = document.getElementById('root');

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
} else {
  console.error('Root element not found!');
}
