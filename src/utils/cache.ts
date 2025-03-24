
/**
 * Utility for caching Buffer instances and other node polyfills
 * to ensure they're available throughout the application
 */

import { Buffer } from 'buffer';
import '../polyfills'; // Ensure polyfills are loaded

// Initialize Buffer immediately
if (typeof window !== 'undefined') {
  console.log('Setting Buffer from cache.ts - immediately on import');
  window.Buffer = Buffer;
  window.global = window;
}

// Create a singleton cache object
class NodePolyfillCache {
  private static instance: NodePolyfillCache;
  private bufferCache: Map<string, Buffer> = new Map();
  
  private constructor() {
    // Initialize with Buffer global to ensure it's available
    if (typeof window !== 'undefined') {
      console.log('NodePolyfillCache constructor: setting Buffer');
      window.Buffer = window.Buffer || Buffer;
      window.global = window.global || window;
      
      // Setup util.inherits properly to prevent prototype errors
      if (!window.util || typeof window.util !== 'object') {
        window.util = {};
      }
      
      if (!window.util.inherits || typeof window.util.inherits !== 'function') {
        window.util.inherits = function(ctor: any, superCtor: any) {
          if (ctor === undefined || ctor === null) {
            throw new TypeError('The constructor to "inherits" must not be null or undefined');
          }
          
          // CRITICAL FIX: Create a dummy function if superCtor is undefined
          if (!superCtor) {
            console.warn('superCtor is undefined in cache.ts, creating dummy constructor');
            superCtor = function(){};
          }
          
          // CRITICAL FIX: Create empty prototype if missing
          if (!superCtor.prototype) {
            console.warn('superCtor.prototype is undefined in cache.ts, creating empty prototype');
            superCtor.prototype = Object.create(null);
          }
          
          ctor.super_ = superCtor;
          Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
        };
      }
    }
  }
  
  public static getInstance(): NodePolyfillCache {
    if (!NodePolyfillCache.instance) {
      NodePolyfillCache.instance = new NodePolyfillCache();
      // Log creation of instance
      console.log('NodePolyfillCache instance created');
    }
    return NodePolyfillCache.instance;
  }
  
  /**
   * Get a cached buffer or create a new one
   */
  public getBuffer(data: string | ArrayBuffer | Uint8Array): Buffer {
    // For simple strings, we can cache the results
    if (typeof data === 'string') {
      const cacheKey = `str:${data}`;
      if (!this.bufferCache.has(cacheKey)) {
        // Ensure Buffer is defined before using
        if (typeof window !== 'undefined' && !window.Buffer) {
          console.warn('Buffer not defined in getBuffer! Setting it.');
          window.Buffer = Buffer;
        }
        this.bufferCache.set(cacheKey, Buffer.from(data));
      }
      return this.bufferCache.get(cacheKey)!;
    }
    
    // For binary data, create a new buffer (doesn't make sense to cache these)
    return Buffer.from(data);
  }
  
  /**
   * Utility to convert ArrayBuffers to Buffers
   */
  public arrayBufferToBuffer(arrayBuffer: ArrayBuffer): Buffer {
    // Ensure Buffer is defined before using
    if (typeof window !== 'undefined' && !window.Buffer) {
      console.warn('Buffer not defined in arrayBufferToBuffer! Setting it.');
      window.Buffer = Buffer;
    }
    return Buffer.from(arrayBuffer);
  }
  
  /**
   * Clear the buffer cache to free memory
   */
  public clearCache(): void {
    this.bufferCache.clear();
  }
  
  /**
   * Ensure all required Node.js polyfills are available
   */
  public ensurePolyfills(): void {
    if (typeof window !== 'undefined') {
      console.log('NodePolyfillCache.ensurePolyfills: Checking Buffer existence');
      
      // Ensure Buffer is available
      if (!window.Buffer) {
        console.warn('Buffer not defined in ensurePolyfills! Setting it.');
        window.Buffer = Buffer;
      }
      
      window.global = window.global || window;
      
      // Check and create util.inherits robustly if needed
      if (!window.util || typeof window.util !== 'object') {
        window.util = {};
      }
      
      if (!window.util.inherits || typeof window.util.inherits !== 'function') {
        window.util.inherits = function(ctor: any, superCtor: any) {
          if (ctor === undefined || ctor === null) {
            throw new TypeError('The constructor to "inherits" must not be null or undefined');
          }
          
          // Create a dummy function if superCtor is undefined
          if (!superCtor) {
            console.warn('Creating replacement for null/undefined superCtor in ensurePolyfills');
            superCtor = function(){};
            superCtor.prototype = Object.create(null);
          } else if (!superCtor.prototype) {
            console.warn('Creating empty prototype for superCtor in ensurePolyfills');
            superCtor.prototype = Object.create(null);
          }
          
          ctor.super_ = superCtor;
          Object.setPrototypeOf(ctor.prototype, superCtor.prototype);
        };
      }
    }
  }
}

// Initialize the cache immediately and ensure polyfills
const cache = NodePolyfillCache.getInstance();
cache.ensurePolyfills();

// Log Buffer status at the end of this file
console.log('Buffer status after cache.ts:', {
  bufferExists: typeof window !== 'undefined' ? Boolean(window.Buffer) : false,
  globalExists: typeof window !== 'undefined' ? Boolean(window.global) : false
});

// Export the singleton instance
export const nodePolyfillCache = NodePolyfillCache.getInstance();

// Export a direct reference to Buffer for convenience
export { Buffer };
