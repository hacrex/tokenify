
/**
 * Utility for caching Buffer instances and other node polyfills
 * to ensure they're available throughout the application
 */

import { Buffer } from 'buffer';
import { customInherits } from './patchInherits';

// Initialize Buffer immediately
if (typeof window !== 'undefined' && !window.Buffer) {
  console.log('Setting Buffer from cache.ts - immediately on import');
  window.Buffer = Buffer;
  window.global = window;
}

// Ensure our custom inherits function is available
if (typeof window !== 'undefined') {
  window.customInherits = window.customInherits || customInherits;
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
      
      // Ensure our custom inherits function is available
      window.customInherits = window.customInherits || customInherits;
    }
  }
  
  public static getInstance(): NodePolyfillCache {
    if (!NodePolyfillCache.instance) {
      NodePolyfillCache.instance = new NodePolyfillCache();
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
      
      // Ensure our custom inherits function is available
      window.customInherits = window.customInherits || customInherits;
    }
  }
}

// Initialize the cache immediately and ensure polyfills
const cache = NodePolyfillCache.getInstance();
cache.ensurePolyfills();

// Log Buffer status at the end of this file
console.log('Buffer status after cache.ts:', Boolean(window.Buffer));

// Export the singleton instance
export const nodePolyfillCache = NodePolyfillCache.getInstance();

// Export a direct reference to Buffer for convenience
export { Buffer };
