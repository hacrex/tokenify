
// Import the Buffer polyfill
import { Buffer } from 'buffer';

// Make Buffer available globally
window.Buffer = Buffer;

// Add the global object for compatibility
if (typeof window !== 'undefined') {
  // Define global for compatibility
  (window as any).global = window;
  
  // Additional polyfills for Node.js built-ins
  // that might be needed by Solana-related libraries
  (window as any).process = {
    env: {},
    version: '',
    nextTick: (fn: Function) => setTimeout(fn, 0)
  };
}

// Console information about polyfills
console.log('Polyfills loaded: Buffer and other Node.js globals');
