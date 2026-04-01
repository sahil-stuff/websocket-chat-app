import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Globe3D from './Globe3D';
import ThemeToggle from '../ui/ThemeToggle';

const LandingPage = ({ onThemeChange }) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white overflow-hidden">
      {/* Theme Toggle */}
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle onThemeChange={onThemeChange} />
      </div>

      {/* Hero Section */}
      <div className="relative h-screen flex items-center justify-center">
        {/* Animated background */}
        <div className="absolute inset-0 opacity-20">
          <Globe3D />
        </div>

        {/* Content */}
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-6xl md:text-8xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-300"
          >
            Location Intelligence
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl md:text-2xl text-gray-300 mb-12 max-w-3xl mx-auto"
          >
            Experience the future of location services with our interactive 3D platform.
            Real-time tracking, spatial queries, and stunning visualizations.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex gap-4 justify-center"
          >
            <button
              onClick={() => navigate('/map')}
              className="px-8 py-4 bg-blue-500 hover:bg-blue-600 rounded-lg text-lg font-semibold transition-all transform hover:scale-105 shadow-lg hover:shadow-blue-500/50"
            >
              Launch 3D Map
            </button>
            <button
              className="px-8 py-4 glass rounded-lg text-lg font-semibold transition-all transform hover:scale-105"
            >
              Learn More
            </button>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 1 }}
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2"
        >
          <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-1 h-3 bg-white/50 rounded-full mt-2"
            />
          </div>
        </motion.div>
      </div>

      {/* Features Section */}
      <div className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.h2
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-bold text-center mb-16"
          >
            Powerful Features
          </motion.h2>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass-dark p-8 rounded-xl hover:bg-white/10 transition-all"
              >
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-2xl font-bold mb-3">{feature.title}</h3>
                <p className="text-gray-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 px-4 bg-gradient-to-r from-blue-600 to-cyan-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to explore?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Start visualizing location data in 3D today
          </p>
          <button
            onClick={() => navigate('/map')}
            className="px-10 py-5 bg-white text-blue-600 rounded-lg text-lg font-bold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-2xl"
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
};

const features = [
  {
    icon: '🌍',
    title: 'Interactive 3D Map',
    description: 'Smooth camera controls, pan, zoom, rotate with stunning Three.js rendering'
  },
  {
    icon: '📍',
    title: 'Smart Markers',
    description: 'Dynamic marker clustering, hover interactions, and real-time updates'
  },
  {
    icon: '⚡',
    title: 'High Performance',
    description: 'Optimized for 10,000+ markers with frustum culling and instanced rendering'
  },
  {
    icon: '🔄',
    title: 'Real-Time Updates',
    description: 'WebSocket-powered live location tracking and instant synchronization'
  },
  {
    icon: '🎯',
    title: 'Spatial Queries',
    description: 'Nearby search, radius queries, and geofencing with MongoDB geospatial indexes'
  },
  {
    icon: '🎨',
    title: 'Premium UI/UX',
    description: 'Modern design, smooth animations, dark/light modes, fully responsive'
  }
];

export default LandingPage;
