
import { defineConfig, ConfigEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import nodePolyfills from 'rollup-plugin-polyfill-node';

// Ensure process is defined globally for the build process
if (typeof process === 'undefined' || !process.env) {
  (globalThis as unknown as { process: { env: Record<string, string> } }).process = { env: {} };
}

// https://vitejs.dev/config/
export default defineConfig((config: ConfigEnv) => {
  const { mode } = config;
  
  return {
    server: {
      host: "::",
      port: 8080,
    },
    plugins: [
      // Add the node polyfills plugin first to ensure it runs before other plugins
      nodePolyfills({
        include: ['buffer', 'process', 'util', 'stream', 'events']
      }),
      react(),
      mode === 'development' ? componentTagger() : null,
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        // Add specific alias for Node.js built-ins
        buffer: 'buffer',
        stream: 'stream-browserify',
        util: 'util',
        process: 'process',
        events: 'events',
        path: 'path-browserify',
        crypto: 'crypto-browserify',
        http: 'stream-http',
        https: 'https-browserify',
        zlib: 'browserify-zlib',
        assert: 'assert',
        // Add a specific alias for estree-walker to use our compatible version
        'estree-walker': path.resolve(__dirname, 'node_modules/estree-walker/dist/estree-walker.umd.js'),
      },
    },
    // Define globals more explicitly
    define: {
      'global': 'globalThis',
      // Add additional globals that need to be available
      '__filename': JSON.stringify('browser-filename'),
      '__dirname': JSON.stringify('browser-dirname'),
      // Make sure process.env is available
      'process.env': JSON.stringify({}),
      // Ensure process is defined
      'process': 'process'
    },
    // More comprehensive optimization for Node.js modules
    optimizeDeps: {
      esbuildOptions: {
        define: {
          global: 'globalThis',
          'process.env': JSON.stringify({}),
          'process': 'process'
        },
        inject: [
          path.resolve(__dirname, './src/polyfills.ts'),
        ],
      },
      // Include these dependencies for optimization and make sure they're pre-bundled
      include: [
        'buffer',
        'process',
        'stream-browserify',
        'util',
        'events',
        '@solana/web3.js',
        '@solana/spl-token',
      ],
      exclude: ['estree-walker']  // Explicitly exclude the problematic package
    },
    // Add specific handling for node built-ins
    build: {
      commonjsOptions: {
        transformMixedEsModules: true,
        exclude: ['estree-walker/**']  // Exclude from CommonJS transformation
      },
      rollupOptions: {
        plugins: [
          nodePolyfills({
            include: ['buffer', 'process', 'util', 'stream', 'events']
          })
        ],
        external: ['estree-walker'],  // Mark as external to avoid processing it
        output: {
          // Stable vendor chunks cache across deploys and keep the entry bundle small
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            // Solana libraries are left in the entry chunk on purpose: they need the Buffer polyfill to run first
            if (id.includes('@noble') || id.includes('@scure')) return 'vendor-crypto';
            if (id.includes('viem') || id.includes('abitype')) return 'vendor-evm';
            if (id.includes('@radix-ui') || id.includes('cmdk') || id.includes('vaul')) return 'vendor-ui';
            if (id.includes('framer-motion')) return 'vendor-motion';
            return undefined;
          },
        },
      },
    }
  };
});
