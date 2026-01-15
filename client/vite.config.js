import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Custom middleware to redirect routes to .html files
function htmlRedirectMiddleware() {
  return {
    name: 'html-redirect',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        // Redirect clean routes to .html files
        const redirects = {
          '/login': '/login.html',
          '/register': '/register.html',
          '/home': '/home.html',
          '/chat': '/chat.html',
          '/profile': '/profile.html',
          '/settings': '/settings.html'
        }
        
        if (redirects[req.url]) {
          res.writeHead(301, { Location: redirects[req.url] })
          res.end()
          return
        }
        
        next()
      })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), htmlRedirectMiddleware()],
  publicDir: path.resolve(__dirname, '../public'),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@store': path.resolve(__dirname, './src/store'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@services': path.resolve(__dirname, './src/services'),
      '@assets': path.resolve(__dirname, './src/assets')
    }
  },
  server: {
    port: 5173,
    // Disable SPA fallback - serve only actual files
    middlewareMode: false,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true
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
    }
  },
  build: {
    rollupOptions: {
      input: {
        // Only build the React app, not the public HTML files
        main: path.resolve(__dirname, 'index.html')
      }
    }
  }
})
