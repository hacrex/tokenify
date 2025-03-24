
/**
 * Utility for caching Buffer instances and other node polyfills
 * to ensure they're available throughout the application
 */

import { Buffer } from 'buffer';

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
          if (!superCtor || !superCtor.prototype) {
            console.warn('Creating empty prototype for superCtor');
            if (superCtor && !superCtor.prototype) {
              superCtor.prototype = Object.create(null);
            }
          }
          return originalInherits(ctor, superCtor);
        };
      }
    }
  }
  
  public static getInstance(): NodePolyfillCache {
    if (!NodePolyfillCache.instance) {
      NodePolyfillCache.instance = new NodePolyfillCache();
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
          if (!superCtor || !superCtor.prototype) {
            console.warn('Creating empty prototype for superCtor');
            if (superCtor && !superCtor.prototype) {
              superCtor.prototype = Object.create(null);
            }
          }
          return originalInherits(ctor, superCtor);
        };
      }
    }
  }
}

// Initialize the cache and ensure polyfills
const cache = NodePolyfillCache.getInstance();
cache.ensurePolyfills();

// Export the singleton instance
export const nodePolyfillCache = NodePolyfillCache.getInstance();

// Export a direct reference to Buffer for convenience
export { Buffer };
