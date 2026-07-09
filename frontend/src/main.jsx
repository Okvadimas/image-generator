import { StrictMode, useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Sun, Moon } from 'lucide-react'
import './index.css'
import App from './App.jsx'
import TestPrompt from './TestPrompt.jsx'
import CarouselStudio from './CarouselStudio.jsx'

function Root() {
  const [page, setPage] = useState('home');
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('app-theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const root = window.document.body;
    if (theme === 'light') {
      root.classList.add('light-mode');
    } else {
      root.classList.remove('light-mode');
    }
    try {
      localStorage.setItem('app-theme', theme);
    } catch (e) {
      console.error(e);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const renderContent = () => {
    if (page === 'test-prompt') {
      return <TestPrompt onBack={() => setPage('home')} />;
    }

    if (page === 'carousel-studio') {
      return <CarouselStudio onBack={() => setPage('home')} />;
    }

    return (
      <App
        onTestPrompt={() => setPage('test-prompt')}
        onCarouselStudio={() => setPage('carousel-studio')}
      />
    );
  };

  return (
    <>
      <button 
        className="theme-toggle-btn" 
        onClick={toggleTheme} 
        aria-label="Toggle Theme"
        title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      {renderContent()}
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
