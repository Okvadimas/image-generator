import React from 'react';
import { 
  Palette, 
  Zap,
  ArrowRight
} from 'lucide-react';

function App({ onTestPrompt, onCarouselStudio }) {
  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '80vh' }}>
      {/* Header */}
      <header className="app-header" style={{ marginBottom: '3rem' }}>
        <div className="app-title-badge">AI Image Generator</div>
        <h1 className="app-title" style={{ fontSize: '3rem', marginBottom: '0.8rem' }}>Image Generator</h1>
        <p className="app-subtitle" style={{ fontSize: '1.1rem', opacity: 0.9 }}>
          Deskripsikan gambar yang ingin Anda buat, lalu AI akan generate prompt & gambar secara otomatis.
        </p>
      </header>

      {/* Studio Selector Grid */}
      <div className="dashboard-grid">
        {/* Carousel Studio Card */}
        <div 
          className="dashboard-card carousel-studio-card" 
          onClick={onCarouselStudio}
        >
          <div className="dashboard-card-icon">
            <Palette size={24} />
          </div>
          <h2 className="dashboard-card-title">Carousel Studio</h2>
          <p className="dashboard-card-desc">
            Buat desain visual carousel multi-slide yang seamless dan profesional dari blueprint Markdown.
          </p>
          <div className="dashboard-card-arrow">
            <ArrowRight size={16} />
          </div>
        </div>

        {/* Test Prompt Card */}
        <div 
          className="dashboard-card test-prompt-card" 
          onClick={onTestPrompt}
        >
          <div className="dashboard-card-icon">
            <Zap size={24} />
          </div>
          <h2 className="dashboard-card-title">Test Prompt</h2>
          <p className="dashboard-card-desc">
            Eksperimen langsung dengan raw prompt tanpa modifier, dan uji output gambar secara instan.
          </p>
          <div className="dashboard-card-arrow">
            <ArrowRight size={16} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
