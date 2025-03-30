
// Self-executing function to initialize polyfills immediately
(function initializePolyfills() {
  // Initialize global process immediately
  if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
    console.info('Initializing polyfills - first step');
    window.process = window.process || { env: {} } as any;
    window.global = window.global || window as any;
  }
})();

// Now import the required polyfills
import { Buffer } from 'buffer';
import process from 'process';
import * as util from 'util';
import './utils/patchInherits';

// Reinforce the polyfills after imports
(function reinforcePolyfills() {
  if (typeof window !== 'undefined') {
    // Log initial status
    console.info('Initial polyfill status:', {
      process: Boolean(window.process),
      buffer: Boolean(window.Buffer),
      global: Boolean(window.global),
      util: Boolean(window.util)
    });

    // Ensure process is available
    window.process = process;
    window.global = window;
    
    // Ensure Buffer is available
    window.Buffer = Buffer;
    
    // Properly set up util
    window.util = util;
    
    // Create a custom version of util with fixed inherits if necessary
    if (!window.customUtil) {
      window.customUtil = { ...util };
      
      // Create a backup version of inherits if the original has issues
      if (typeof util.inherits === 'function') {
        window.customUtil.inherits = function inheritsPolyfill(ctor: any, superCtor: any) {
          if (superCtor) {
            ctor.super_ = superCtor;
            Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
          }
        };
      }
    }
    
    // Log success
    console.info('Polyfills loaded:', {
      process: Boolean(window.process),
      buffer: Boolean(window.Buffer)
    });
  }
})();

// Declare the globals we're patching so TypeScript is aware
declare global {
  interface Window {
    process: typeof process;
    Buffer: typeof Buffer;
    global: typeof globalThis;
    util: typeof util;
    customUtil: any;
    customInherits?: (ctor: any, superCtor: any) => void;
  }
}

export {};
