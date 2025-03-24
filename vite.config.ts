
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Add specific alias for buffer and stream
      "buffer": "buffer",
      "stream": "stream-browserify"
    },
  },
  // Define globals more explicitly
  define: {
    'global': 'globalThis',
    'process.env': process.env
  },
  // More comprehensive optimization for Node.js modules
  optimizeDeps: {
    esbuildOptions: {
      define: {
        global: 'globalThis',
      },
    },
    // Include these dependencies for optimization
    include: [
      'buffer',
      'process',
      'stream-browserify',
    ]
  },
  // Add specific handling for node built-ins
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      // External libraries that should not be bundled
      external: [],
    },
  }
}));
