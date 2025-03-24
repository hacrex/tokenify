
/**
 * Utility for caching Buffer instances and other node polyfills
 * to ensure they're available throughout the application
 */

import { Buffer } from 'buffer';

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
      window.Buffer = window.Buffer || Buffer;
      window.global = window.global || window;
      
      // Ensure proper prototype chain for util.inherits
      if (window.util && typeof window.util.inherits === 'function') {
        const originalInherits = window.util.inherits;
        window.util.inherits = function(ctor: any, superCtor: any) {
          // Create empty objects if needed to prevent prototype errors
          if (!superCtor) {
            console.warn('Creating replacement for null/undefined superCtor');
            superCtor = function(){};
            superCtor.prototype = Object.create(null);
          } else if (!superCtor.prototype) {
            console.warn('Creating empty prototype for superCtor');
            superCtor.prototype = Object.create(null);
          }
          return originalInherits(ctor, superCtor);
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
      // Ensure Buffer is available
      window.Buffer = window.Buffer || Buffer;
      window.global = window.global || window;
      
      // Check and fix util.inherits if needed
      if (window.util && typeof window.util.inherits === 'function') {
        const originalInherits = window.util.inherits;
        window.util.inherits = function(ctor: any, superCtor: any) {
          if (!superCtor) {
            console.warn('Creating replacement for null/undefined superCtor in ensurePolyfills');
            superCtor = function(){};
            superCtor.prototype = Object.create(null);
          } else if (!superCtor.prototype) {
            console.warn('Creating empty prototype for superCtor in ensurePolyfills');
            superCtor.prototype = Object.create(null);
          }
          return originalInherits(ctor, superCtor);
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
