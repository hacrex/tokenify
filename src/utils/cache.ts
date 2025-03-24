
/**
 * Utility for caching Buffer instances and other node polyfills
 * to ensure they're available throughout the application
 */

// Initialize empty process immediately before imports
if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
  console.log('Setting empty process in cache.ts (before imports)');
  window.process = window.process || { env: {} } as any;
}

import { Buffer } from 'buffer';
import process from 'process';
import { customInherits } from './patchInherits';

// Initialize Buffer and process immediately
if (typeof window !== 'undefined') {
  console.log('Setting polyfills from cache.ts - immediately on import');
  window.process = window.process || process;
  window.Buffer = window.Buffer || Buffer;
  window.global = window.global || window;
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
    // Initialize with polyfill globals to ensure they're available
    if (typeof window !== 'undefined') {
      console.log('NodePolyfillCache constructor: setting polyfills');
      window.process = window.process || process;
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
      console.log('NodePolyfillCache.ensurePolyfills: Checking polyfills');
      
      // Ensure Process is available
      if (!window.process) {
        console.warn('Process not defined in ensurePolyfills! Setting it.');
        window.process = process;
      }
      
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

// Log polyfill status at the end of this file
console.log('Polyfill status after cache.ts:', {
  process: Boolean(window.process),
  buffer: Boolean(window.Buffer)
});

// Export the singleton instance
export const nodePolyfillCache = NodePolyfillCache.getInstance();

// Export direct references for convenience
export { Buffer, process };
