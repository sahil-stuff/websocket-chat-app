import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '')
  
  // Determine if we should use proxy (only if using localhost backend)
  const useProxy = !env.VITE_API_URL || env.VITE_API_URL.includes('localhost')
  
  console.log('🔧 Vite Config:')
  console.log('  - Mode:', mode)
  console.log('  - API URL:', env.VITE_API_URL || 'not set')
  console.log('  - Use Proxy:', useProxy)
  
  return {
    plugins: [react()],
    publicDir: 'public',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@components': path.resolve(__dirname, './src/components'),
        '@pages': path.resolve(__dirname, './src/pages'),
        '@store': path.resolve(__dirname, './src/store'),
        '@hooks': path.resolve(__dirname, './src/hooks'),
        '@utils': path.resolve(__dirname, './src/utils'),
        '@services': path.resolve(__dirname, './src/services'),
        '@assets': path.resolve(__dirname, './src/assets'),
        // Add shared folder alias for Vercel build
        'shared': path.resolve(__dirname, '../shared')
      }
    },
    server: {
      host: true,
      port: 5173,
      allowedHosts: [
        '.ngrok-free.app',
        '.trycloudflare.com',
        '.pinggy-free.link',
        '.vercel.app',
        '.onrender.com',
        'defendant-extreme-boxed-westminster.trycloudflare.com'
      ],
      // Only use proxy if connecting to localhost backend
      proxy: useProxy ? {
        '/api': {
          target: 'http://localhost:4000',
          changeOrigin: true,
          rewrite: (path) => {
            console.log('[Vite Proxy] Forwarding:', path);
            return path;
          }
        },
        '/socket.io': {
          target: 'http://localhost:4000',
          ws: true
        },
        '/uploads': {
          target: 'http://localhost:4000',
          changeOrigin: true
        },
        '/avatars': {
          target: 'http://localhost:4000',
          changeOrigin: true
        }
      } : undefined
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      commonjsOptions: {
        include: [/shared/, /node_modules/]
      },
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
            'map-vendor': ['leaflet', 'react-leaflet']
          }
        }
      }
    }
  }
})
