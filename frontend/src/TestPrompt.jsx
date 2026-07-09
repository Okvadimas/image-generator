import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Settings,
  Download,
  RotateCcw,
  Image,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Zap,
  Clock,
  Trash2,
  ArrowLeft,
  Maximize2
} from 'lucide-react';

function TestPrompt({ onBack }) {
  // Form
  const [prompt, setPrompt] = useState('');
  const [imageSize, setImageSize] = useState('1024x1024');
  const [imageQuality, setImageQuality] = useState('auto');

  // Settings
  const [showConfig, setShowConfig] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('http://localhost:5678/webhook/test-prompt');

  // App States
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [resultData, setResultData] = useState(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);

  // History
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('testPromptHistory') || '[]');
    } catch { return []; }
  });
  const [showHistory, setShowHistory] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState('');
  const [toastShow, setToastShow] = useState(false);
  const [toastError, setToastError] = useState(false);

  // Fullscreen
  const [isFullscreen, setIsFullscreen] = useState(false);

  const timerRef = useRef(null);

  const triggerToast = (msg, isError = false) => {
    setToastMessage(msg);
    setToastError(isError);
    setToastShow(true);
  };

  useEffect(() => {
    if (toastShow) {
      const timer = setTimeout(() => setToastShow(false), 3500);
      return () => clearTimeout(timer);
    }
  }, [toastShow]);

  // Timer for loading
  useEffect(() => {
    if (isLoading) {
      setElapsedTime(0);
      timerRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isLoading]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const handleCopyPrompt = () => {
    const textToCopy = resultData?.prompt_used || prompt;
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopiedPrompt(true);
    triggerToast("Prompt copied to clipboard!");
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const getImageSrc = () => {
    if (!resultData) return null;
    if (resultData.image_b64) {
      return `data:image/png;base64,${resultData.image_b64}`;
    }
    if (resultData.image_url) {
      return resultData.image_url;
    }
    return null;
  };

  const addToHistory = (promptText, imageData) => {
    const entry = {
      id: Date.now(),
      prompt: promptText,
      timestamp: new Date().toISOString(),
      hasImage: !!imageData
    };
    const updated = [entry, ...history].slice(0, 20);
    setHistory(updated);
    localStorage.setItem('testPromptHistory', JSON.stringify(updated));
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('testPromptHistory');
    triggerToast("History cleared");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) {
      triggerToast("Masukkan prompt terlebih dahulu!", true);
      return;
    }

    setIsLoading(true);
    setResultData(null);
    setLoadingStep("Mengirim prompt ke n8n workflow...");

    try {
      setLoadingStep("Generating image with gpt-image-2...");

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          size: imageSize,
          quality: imageQuality
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}`);
      }

      setLoadingStep("Menerima hasil generate...");
      const data = await response.json();

      if (!data || !data.success) {
        throw new Error("Response tidak valid dari n8n workflow.");
      }

      setResultData(data);
      addToHistory(prompt.trim(), data);
      setIsLoading(false);
      triggerToast("Image berhasil di-generate!");

    } catch (error) {
      console.error(error);
      setIsLoading(false);
      triggerToast(`Gagal: ${error.message}`, true);
    }
  };

  const handleReset = () => {
    setResultData(null);
    setPrompt('');
    setElapsedTime(0);
  };

  const handleDownload = () => {
    const src = getImageSrc();
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    const safeName = prompt.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_').substring(0, 40);
    a.download = `${safeName || 'generated'}_${new Date().toISOString().split('T')[0]}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const imageSrc = getImageSrc();

  return (
    <div className="app-container">
      {/* Toast */}
      <div className={`toast ${toastShow ? 'show' : ''} ${toastError ? 'error' : ''}`}>
        {toastError
          ? <AlertCircle className="toast-success-icon" size={20} />
          : <CheckCircle2 className="toast-success-icon" size={20} />
        }
        <span>{toastMessage}</span>
      </div>

      {/* Fullscreen Image Modal */}
      {isFullscreen && imageSrc && (
        <div className="fullscreen-overlay" onClick={() => setIsFullscreen(false)}>
          <img src={imageSrc} alt="Fullscreen preview" className="fullscreen-image" />
          <button className="fullscreen-close" onClick={() => setIsFullscreen(false)}>✕</button>
        </div>
      )}

      {/* Header */}
      <header className="app-header">
        {onBack && (
          <button className="btn-back" onClick={onBack}>
            <ArrowLeft size={16} />
            Kembali
          </button>
        )}
        <div className="app-title-badge" style={{ background: 'rgba(236, 72, 153, 0.1)', borderColor: 'rgba(236, 72, 153, 0.25)', color: '#f472b6' }}>
          <Zap size={12} style={{ verticalAlign: '-1px', marginRight: '0.3rem' }} />
          Testing Mode
        </div>
        <h1 className="app-title">Test Prompt</h1>
        <p className="app-subtitle">
          Input prompt langsung → generate gambar → lihat hasilnya. Tanpa AI prompt enhancer, tanpa upload Drive.
        </p>
      </header>

      {/* Form Card */}
      <section className="glass-card">
        <h2 className="form-title">
          <Sparkles size={18} />
          Direct Prompt
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Image Prompt</label>
            <textarea
              className="form-textarea"
              placeholder="Tulis prompt gambar secara langsung, misalnya: A cute cat wearing a tiny astronaut helmet floating in space with stars and nebula in the background, digital art style..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={5}
              required
            />
            <div className="prompt-char-count">
              {prompt.length} karakter
            </div>
          </div>

          {/* Size & Quality Selectors */}
          <div className="option-row">
            <div className="option-group">
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Ukuran</label>
              <div className="pill-group">
                {['1024x1024', '1792x1024', '1024x1792', '1280x1024', '1024x1280', '1536x1024', '1024x1536'].map(size => (
                  <button
                    key={size}
                    type="button"
                    className={`pill ${imageSize === size ? 'active' : ''}`}
                    onClick={() => setImageSize(size)}
                  >
                    {size === '1024x1024' ? '1:1' : 
                     size === '1792x1024' ? '16:9 Landscape' : 
                     size === '1024x1792' ? '9:16 Portrait' : 
                     size === '1280x1024' ? '5:4 Landscape' : 
                     size === '1024x1280' ? '4:5 Portrait' : 
                     size === '1536x1024' ? '3:2 Landscape' : '2:3 Portrait'}
                  </button>
                ))}
              </div>
            </div>

            <div className="option-group">
              <label className="form-label" style={{ fontSize: '0.8rem' }}>Kualitas</label>
              <div className="pill-group">
                {['auto', 'low', 'medium', 'high'].map(q => (
                  <button
                    key={q}
                    type="button"
                    className={`pill ${imageQuality === q ? 'active' : ''}`}
                    onClick={() => setImageQuality(q)}
                  >
                    {q.charAt(0).toUpperCase() + q.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Settings Accordion */}
          <div className="config-trigger" onClick={() => setShowConfig(!showConfig)}>
            <span><Settings size={14} style={{ verticalAlign: '-2px', marginRight: '0.4rem' }} />Pengaturan Webhook</span>
            {showConfig ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>

          {showConfig && (
            <div className="form-group" style={{ padding: '0 0.25rem 1rem' }}>
              <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Webhook URL (POST)
              </label>
              <input
                type="text"
                className="form-input"
                style={{ fontSize: '0.85rem' }}
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
              />
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={isLoading}>
            {isLoading ? (
              <>Generating...</>
            ) : (
              <>
                <Zap size={20} />
                Generate Image
              </>
            )}
          </button>
        </form>
      </section>

      {/* Prompt History */}
      {history.length > 0 && !isLoading && !resultData && (
        <div className="history-section">
          <div className="history-header" onClick={() => setShowHistory(!showHistory)}>
            <span className="history-label">
              <Clock size={14} />
              Prompt History ({history.length})
            </span>
            <span className="prompt-card-toggle">
              {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </span>
          </div>
          {showHistory && (
            <div className="history-list">
              {history.map(entry => (
                <div
                  key={entry.id}
                  className="history-item"
                  onClick={() => setPrompt(entry.prompt)}
                >
                  <span className="history-prompt-text">{entry.prompt}</span>
                  <span className="history-time">
                    {new Date(entry.timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
              <button className="btn-clear-history" onClick={(e) => { e.stopPropagation(); clearHistory(); }}>
                <Trash2 size={13} />
                Hapus Semua History
              </button>
            </div>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="loading-state">
          <div className="spinner-ring"></div>
          <p className="loading-text">Generating Image</p>
          <p className="loading-sub">{loadingStep}</p>
          <div className="loading-timer">
            <Clock size={14} />
            {formatTime(elapsedTime)}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !resultData && history.length === 0 && (
        <div className="empty-state">
          <Image className="empty-icon" />
          <h3 className="empty-title">Belum ada gambar</h3>
          <p style={{ fontSize: '0.9rem', maxWidth: '360px', lineHeight: '1.5' }}>
            Tulis prompt gambar di atas lalu klik "Generate Image" untuk langsung generate.
          </p>
        </div>
      )}

      {/* Result Section */}
      {!isLoading && resultData && (
        <div className="result-section">
          {/* Header */}
          <div className="result-header">
            <h3 className="result-title">Hasil Generate</h3>
            <div className="result-actions">
              {imageSrc && (
                <>
                  <button onClick={() => setIsFullscreen(true)} className="btn-secondary">
                    <Maximize2 size={15} />
                    Fullscreen
                  </button>
                  <button onClick={handleDownload} className="btn-secondary">
                    <Download size={15} />
                    Download
                  </button>
                </>
              )}
              <button onClick={handleReset} className="btn-secondary">
                <RotateCcw size={15} />
                Generate Lagi
              </button>
            </div>
          </div>

          {/* Generation Info */}
          {elapsedTime > 0 && (
            <div className="generation-info">
              <Clock size={14} />
              <span>Generated in {formatTime(elapsedTime)}</span>
              <span className="info-divider">•</span>
              <span>{imageSize}</span>
              <span className="info-divider">•</span>
              <span>Quality: {imageQuality}</span>
            </div>
          )}

          {/* Image Preview */}
          <div className="image-preview-wrapper" style={{ aspectRatio: imageSize.replace('x', ' / ') }}>
            {imageSrc ? (
              <img
                src={imageSrc}
                alt="Generated image"
                onClick={() => setIsFullscreen(true)}
                style={{ cursor: 'pointer' }}
              />
            ) : (
              <div className="image-loading-shimmer" style={{ aspectRatio: imageSize.replace('x', ' / ') }}>
                <Image size={36} strokeWidth={1} />
                <span>Image tidak tersedia</span>
              </div>
            )}
          </div>

          {/* Prompt Used */}
          {resultData.prompt_used && (
            <div className="prompt-card">
              <div className="prompt-card-header">
                <span className="prompt-card-label">
                  <Sparkles size={13} />
                  Prompt yang Digunakan
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button
                    className="prompt-card-toggle"
                    onClick={handleCopyPrompt}
                    title="Copy prompt"
                  >
                    {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
              <p className="prompt-text">{resultData.prompt_used}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default TestPrompt;
