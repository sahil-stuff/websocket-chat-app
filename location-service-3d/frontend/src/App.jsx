import { Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import LandingPage from './components/landing/LandingPage';
import MapView from './components/map/MapView';
import LoadingScreen from './components/ui/LoadingScreen';

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    // Simulate initial loading
    const loadResources = async () => {
      setLoadingProgress(20);
      await new Promise(resolve => setTimeout(resolve, 300));
      
      setLoadingProgress(50);
      await new Promise(resolve => setTimeout(resolve, 300));
      
      setLoadingProgress(80);
      await new Promise(resolve => setTimeout(resolve, 300));
      
      setLoadingProgress(100);
      await new Promise(resolve => setTimeout(resolve, 200));
      
      setIsLoading(false);
    };

    loadResources();

    // Load theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.classList.toggle('dark', savedTheme === 'dark');
  }, []);

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
  };

  if (isLoading) {
    return <LoadingScreen progress={loadingProgress} message="Initializing 3D Map" />;
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <Routes>
        <Route path="/" element={<LandingPage onThemeChange={handleThemeChange} />} />
        <Route path="/map" element={<MapView theme={theme} onThemeChange={handleThemeChange} />} />
      </Routes>
    </div>
  );
}

export default App;
