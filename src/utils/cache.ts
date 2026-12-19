
import { inherits } from "./patchInherits";

// Cache implementation with TTL (Time to Live)
class Cache {
  private cache: Record<string, { value: unknown; expiry: number }> = {};

  constructor() {
    // Initialize cache
    this.cache = {};
    console.log('Cache initialized');
  }

  // Set a value in the cache with optional TTL
  set(key: string, value: unknown, ttlSeconds = 300): void {
    const expiry = Date.now() + ttlSeconds * 1000;
    this.cache[key] = { value, expiry };
  }

  // Get a value from the cache
  get<T>(key: string): T | null {
    const item = this.cache[key];
    
    // Check if the item exists and is not expired
    if (item && item.expiry > Date.now()) {
      return item.value as T;
    }
    
    // Remove expired item
    if (item) {
      delete this.cache[key];
    }
    
    return null;
  }

  // Remove an item from the cache
  delete(key: string): void {
    delete this.cache[key];
  }

  // Clear all items from the cache
  clear(): void {
    this.cache = {};
  }

  // Clean expired items (can be called periodically)
  cleanExpired(): void {
    const now = Date.now();
    Object.keys(this.cache).forEach(key => {
      if (this.cache[key].expiry < now) {
        delete this.cache[key];
      }
    });
  }
}

// Create a singleton instance
const cache = new Cache();

export default cache;
