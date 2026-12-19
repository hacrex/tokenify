
/**
 * Browser shim for Node's util.inherits, which some wallet and crypto dependencies expect.
 * Addresses the "Cannot set property inherits of #<Object> which has only a getter" error.
 *
 * NOTE: this was originally added for the legacy @metaplex-foundation/js + bundlr stack, which
 * has been removed. It is kept as harmless insurance and is a candidate for deletion once the
 * app has been smoke-tested in a browser without it.
 */

type Constructor = { prototype?: object | null; super_?: unknown };
type UtilLike = Record<string, unknown> & { inherits?: unknown };

declare global {
  interface Window {
    customInherits?: typeof customInherits;
    util?: UtilLike;
    customUtil?: UtilLike;
  }
}

// Ensure process is defined
if (typeof window !== 'undefined' && (!window.process || !window.process.env)) {
  window.process = window.process || ({ env: {} } as unknown as NodeJS.Process);
}

// Our custom inherits function that works properly
export function customInherits(ctor: Constructor | null | undefined, superCtor?: Constructor | null): void {
  if (ctor === undefined || ctor === null) {
    throw new TypeError('The constructor to "inherits" must not be null or undefined');
  }

  // If superCtor is undefined, create a placeholder
  const parent: Constructor = superCtor || (function () {} as unknown as Constructor);

  // If the parent has no prototype, create an empty one
  if (!parent.prototype) {
    parent.prototype = Object.create(null);
  }

  ctor.super_ = parent;
  Object.setPrototypeOf(ctor.prototype as object, parent.prototype as object);
}

// Function to patch modules that use util.inherits
export function patchUtilInherits(): void {
  if (typeof window === 'undefined') return;

  // Store our custom inherits function globally so it can be accessed everywhere
  window.customInherits = customInherits;

  const win = window as Window & { require?: (id: string) => UtilLike };
  if (typeof win.require === 'function') {
    const originalRequire = win.require;
    win.require = (path: string) => {
      const result = originalRequire(path);
      if (path === 'util' && result && typeof result.inherits === 'function') {
        result.inherits = customInherits;
      }
      return result;
    };
  }

  if (window.util) {
    try {
      window.customUtil = Object.assign({}, window.util, { inherits: customInherits });
    } catch (err) {
      console.error('Error patching util:', err);
    }
  }
}

// Execute the patch immediately
patchUtilInherits();

// Export for convenience
export { customInherits as inherits };
