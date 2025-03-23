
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
  
  // Add browser-crypto polyfills
  (window as any).crypto = window.crypto;
}

// Polyfill TextEncoder if not available
if (typeof TextEncoder === 'undefined') {
  (window as any).TextEncoder = function TextEncoder() {};
  (window as any).TextEncoder.prototype.encode = function encode(str: string) {
    const buf = new ArrayBuffer(str.length);
    const bufView = new Uint8Array(buf);
    for (let i = 0; i < str.length; i++) {
      bufView[i] = str.charCodeAt(i);
    }
    return bufView;
  };
}

// Console information about polyfills
console.log('Polyfills loaded: Buffer and other Node.js globals');
