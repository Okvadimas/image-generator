import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Upload,
  FileText,
  X,
  Clock,
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Zap,
  Eye,
  EyeOff,
  Palette,
  Target,
  Lightbulb,
  ExternalLink,
  HardDrive,
  Scissors,
  Grid3x3
} from 'lucide-react';
import instructionText from '../../instruction.md?raw';

const FILE_SLOTS = [
  { key: 'readme_md', label: 'README.md', description: 'Business knowledge & objectives', icon: Target },
  { key: 'carousel_md', label: 'carousel.md', description: 'Narrative blueprint & slide flow', icon: Palette },
  { key: 'design_brief_md', label: 'design-brief.md', description: 'Visual design system', icon: Lightbulb },
];

const VARIANT_STYLES = [
  { label: 'Safe', color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.25)', desc: 'Balanced, brand-consistent, professional' },
  { label: 'High Engagement', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.25)', desc: 'Dynamic, emotionally engaging, high contrast' },
  { label: 'Creative', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.1)', border: 'rgba(139, 92, 246, 0.25)', desc: 'Original visual metaphors, unique compositions' },
];

function CarouselStudio({ onBack }) {
  // Wizard step
  const [step, setStep] = useState(1);

  // Step 1: Files
  const [files, setFiles] = useState({ readme_md: null, carousel_md: null, design_brief_md: null });
  const [fileContents, setFileContents] = useState({ readme_md: '', carousel_md: '', design_brief_md: '' });
  const [expandedFile, setExpandedFile] = useState(null);

  // Step 2: Prompts
  const [prompts, setPrompts] = useState([]);
  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [editedPrompts, setEditedPrompts] = useState([]);
  const [copiedIdx, setCopiedIdx] = useState(-1);

  // Step 3 & 4: Image generation
  const [imageSize, setImageSize] = useState('1024x1024');
  const [imageQuality, setImageQuality] = useState('low');
  const [imageCount, setImageCount] = useState(2);
  const [resultData, setResultData] = useState(null);

  // Step 5: Image Slicer
  const [sliceCount, setSliceCount] = useState(0);
  const [gridCols, setGridCols] = useState(0);
  const [gridRows, setGridRows] = useState(0);
  const [slicedImages, setSlicedImages] = useState([]);
  const [slicingImageIdx, setSlicingImageIdx] = useState(0);
  const [isSlicing, setIsSlicing] = useState(false);
  const [forceInstagramRatio, setForceInstagramRatio] = useState(true); // Default to true for best IG ratio
  const [outerMarginTop, setOuterMarginTop] = useState(0); // Default 0px trim per request
  const [outerMarginRight, setOuterMarginRight] = useState(0);
  const [outerMarginBottom, setOuterMarginBottom] = useState(0);
  const [outerMarginLeft, setOuterMarginLeft] = useState(0);
  const [gutterX, setGutterX] = useState(0); // Default 0px horizontal gap per request
  const [gutterY, setGutterY] = useState(0); // Default 0px vertical gap per request
  const [innerCropPadding, setInnerCropPadding] = useState(0); // Default 0px inside crop padding per request
  const [promptModel, setPromptModel] = useState('gpt-5.4'); // Default to gpt-5.4-nano per request
  const [customModel, setCustomModel] = useState('gpt-5'); // Custom model option
  const canvasRef = useRef(null);

  // Loading
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);

  // Settings
  const [showConfig, setShowConfig] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('http://localhost:5678/webhook/carousel-studio');

  // Toast
  const [toastMessage, setToastMessage] = useState('');
  const [toastShow, setToastShow] = useState(false);
  const [toastError, setToastError] = useState(false);

  // Fullscreen
  const [fullscreenSrc, setFullscreenSrc] = useState(null);

  // Drag states
  const [dragOverKey, setDragOverKey] = useState(null);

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

  // Timer
  useEffect(() => {
    if (isLoading) {
      setElapsedTime(0);
      timerRef.current = setInterval(() => setElapsedTime(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isLoading]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  // File handling
  const readFileContent = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.readAsText(file);
    });
  };

  const handleFileSelect = async (slotKey, file) => {
    if (!file) return;
    const content = await readFileContent(file);
    setFiles(prev => ({ ...prev, [slotKey]: file }));
    setFileContents(prev => ({ ...prev, [slotKey]: content }));
    triggerToast(`${file.name} loaded`);
  };

  const handleFileDrop = async (e, slotKey) => {
    e.preventDefault();
    setDragOverKey(null);
    const file = e.dataTransfer.files[0];
    if (file) await handleFileSelect(slotKey, file);
  };

  const handleDragOver = (e, slotKey) => {
    e.preventDefault();
    setDragOverKey(slotKey);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOverKey(null);
  };

  const removeFile = (slotKey) => {
    setFiles(prev => ({ ...prev, [slotKey]: null }));
    setFileContents(prev => ({ ...prev, [slotKey]: '' }));
  };

  const allFilesUploaded = Object.values(files).every(f => f !== null);

  // Calculate optimal grid based on slide count and image aspect ratio
  const calculateGrid = useCallback((count, imgWidth, imgHeight) => {
    if (count <= 0) return { rows: 1, cols: 1 };
    if (count === 1) return { rows: 1, cols: 1 };

    const aspectRatio = imgWidth / imgHeight;

    // Try to find the most balanced grid
    // For landscape images, prefer more columns; for portrait, prefer more rows
    let bestRows = 1;
    let bestCols = count;
    let bestScore = Infinity;

    for (let cols = 1; cols <= count; cols++) {
      if (count % cols !== 0) continue;
      const rows = count / cols;

      // Calculate the aspect ratio of each cell
      const cellWidth = imgWidth / cols;
      const cellHeight = imgHeight / rows;
      const cellAspect = cellWidth / cellHeight;

      // Prefer cells closer to portrait (good for carousel slides ~1080x1350)
      // Target aspect ratio for carousel slides: 1080/1350 = 0.8
      const targetAspect = 0.8;
      const score = Math.abs(cellAspect - targetAspect) + Math.abs(rows - cols) * 0.1;

      if (score < bestScore) {
        bestScore = score;
        bestRows = rows;
        bestCols = cols;
      }
    }

    // If no exact division, try nearest that works
    if (bestRows === 1 && count > 3) {
      const sqrt = Math.sqrt(count);
      bestCols = Math.ceil(sqrt);
      bestRows = Math.ceil(count / bestCols);
    }

    return { rows: bestRows, cols: bestCols };
  }, []);

  // Get optimal custom size based on slide count for Instagram 4:5 slides
  const getCustomGridSize = useCallback((count = sliceCount) => {
    if (!count) return { width: 1024, height: 1024, ratioText: '1:1', isStandard: true };
    
    // Auto calculate layout grid
    const { rows, cols } = calculateGrid(count, 1024, 1024);
    
    // Ideal slide aspect ratio is 4:5 (0.8)
    // Canvas total units: Width = cols * 4, Height = rows * 5
    const unitsWidth = cols * 4;
    const unitsHeight = rows * 5;
    
    const ratioVal = unitsWidth / unitsHeight;
    const ratioText = `${unitsWidth}:${unitsHeight}`;
    
    // Standard sizes lookup
    if (cols === 2 && rows === 2) return { width: 1024, height: 1024, ratioText: '1:1', isStandard: true, cols, rows }; // 8:10 -> 4:5 each slide fits in standard 1:1
    if (cols === 1 && rows === 1) return { width: 1024, height: 1024, ratioText: '1:1', isStandard: true, cols, rows };
    
    // Calculate base dimensions targeting around 1.5M - 2M total pixels (standard for AI generators)
    const targetPixels = 1920000;
    const height = Math.round(Math.sqrt(targetPixels / ratioVal));
    const width = Math.round(height * ratioVal);
    
    // Snap to neat round numbers
    const roundW = Math.round(width / 16) * 16;
    const roundH = Math.round(height / 16) * 16;
    
    return {
      width: roundW,
      height: roundH,
      ratioText,
      isStandard: false,
      cols,
      rows
    };
  }, [sliceCount, calculateGrid]);

  const getRecommendedSizeText = () => {
    if (!sliceCount) return '';
    const custom = getCustomGridSize();
    if (custom.isStandard) {
      return `💡 Rekomendasi: 1:1 (Grid ${custom.cols || 2}x${custom.rows || 2})`;
    }
    return `💡 Rekomendasi Custom: Aspek rasio optimal ${custom.ratioText} (${custom.width}x${custom.height} px) untuk grid ${custom.cols}x${custom.rows} slide tanpa padding.`;
  };

  // Auto-detect slide count from carousel.md content
  const detectSlideCount = useCallback((carouselContent) => {
    if (!carouselContent) return 0;
    
    const numbers = [];
    
    // 1. Search for "Slide [Number]" or "SLIDE [Number]" or "Slide#[Number]"
    const slideRegex = /(?:slide|SLIDE)\s*#?\s*(\d+)/gi;
    let match;
    while ((match = slideRegex.exec(carouselContent)) !== null) {
      const num = parseInt(match[1], 10);
      if (num > 0 && num <= 20) {
        numbers.push(num);
      }
    }
    
    // 2. Fallback: Search for numbered headings like "## 1.", "### 1", "## [1]" (common in drafts)
    if (numbers.length === 0) {
      const headingRegex = /(?:^|\n)\s*#{2,4}\s*(\d+)(?:\.|\s)/g;
      while ((match = headingRegex.exec(carouselContent)) !== null) {
        const num = parseInt(match[1], 10);
        if (num > 0 && num <= 20) {
          numbers.push(num);
        }
      }
    }
    
    if (numbers.length > 0) {
      return Math.max(...numbers);
    }
    
    return 0;
  }, []);

  // Slice image into individual slides using Canvas API
  const sliceImage = useCallback((imageSrc, rows, cols, totalSlides, useInstagramRatio = false, marginTop = 0, marginRight = 0, marginBottom = 0, marginLeft = 0, gapX = 10, gapY = 10, innerPadding = 5) => {
    return new Promise((resolve) => {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        // Calculate the raw grid cell width & height (subtracting outer margins and inner gutters)
        const usableWidth = img.width - (marginLeft + marginRight);
        const totalGutterX = gapX * (cols - 1);
        const rawCellWidth = Math.floor((usableWidth - totalGutterX) / cols);

        const usableHeight = img.height - (marginTop + marginBottom);
        const totalGutterY = gapY * (rows - 1);
        const rawCellHeight = Math.floor((usableHeight - totalGutterY) / rows);

        let finalCellWidth = rawCellWidth;
        let finalCellHeight = rawCellHeight;
        let cropOffsetX = 0;
        let cropOffsetY = 0;

        // If forceInstagramRatio is enabled, calculate optimal 4:5 crop window inside each cell
        if (useInstagramRatio) {
          const targetRatio = 0.8; // 4:5 ratio
          const cellRatio = rawCellWidth / rawCellHeight;

          if (cellRatio > targetRatio) {
            // Cell is wider than 4:5, shrink width and center horizontally
            finalCellWidth = Math.floor(rawCellHeight * targetRatio);
            cropOffsetX = Math.floor((rawCellWidth - finalCellWidth) / 2);
          } else if (cellRatio < targetRatio) {
            // Cell is taller than 4:5, shrink height and center vertically
            finalCellHeight = Math.floor(rawCellWidth / targetRatio);
            cropOffsetY = Math.floor((rawCellHeight - finalCellHeight) / 2);
          }
        }

        // Subtract extra inner padding to shave off card borders
        const finalDrawWidth = finalCellWidth - (innerPadding * 2);
        const finalDrawHeight = finalCellHeight - (innerPadding * 2);

        const slides = [];

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const slideIdx = r * cols + c;
            if (slideIdx >= totalSlides) break;

            const canvas = document.createElement('canvas');
            canvas.width = finalDrawWidth;
            canvas.height = finalDrawHeight;
            const ctx = canvas.getContext('2d');

            // Calculate start coordinates for the cell
            const cellX = marginLeft + c * (rawCellWidth + gapX);
            const cellY = marginTop + r * (rawCellHeight + gapY);

            // Draw cropped segment onto canvas
            ctx.drawImage(
              img,
              cellX + cropOffsetX + innerPadding,
              cellY + cropOffsetY + innerPadding,
              finalDrawWidth,
              finalDrawHeight,
              0, 0,
              finalDrawWidth,
              finalDrawHeight
            );

            slides.push({
              index: slideIdx,
              label: `Slide ${slideIdx + 1}`,
              dataUrl: canvas.toDataURL('image/png'),
              width: finalDrawWidth,
              height: finalDrawHeight,
            });
          }
        }

        resolve(slides);
      };
      img.onerror = () => resolve([]);
      img.src = imageSrc;
    });
  }, []);

  // Handle slice action
  const handleSliceImage = async (imgIdx) => {
    const imgData = resultData?.images?.[imgIdx];
    if (!imgData) return;

    const src = getImgSrc(imgData);
    if (!src) {
      triggerToast('Image source tidak tersedia!', true);
      return;
    }

    if (sliceCount <= 0 || gridRows <= 0 || gridCols <= 0) {
      triggerToast('Atur jumlah slide terlebih dahulu!', true);
      return;
    }

    setIsSlicing(true);
    setSlicingImageIdx(imgIdx);

    try {
      const slides = await sliceImage(
        src,
        gridRows,
        gridCols,
        sliceCount,
        forceInstagramRatio,
        outerMarginTop,
        outerMarginRight,
        outerMarginBottom,
        outerMarginLeft,
        gutterX,
        gutterY,
        innerCropPadding
      );
      if (slides.length === 0) {
        throw new Error('Gagal memotong gambar');
      }
      setSlicedImages(slides);
      setStep(5);
      triggerToast(`Berhasil dipotong menjadi ${slides.length} slide!`);
    } catch (error) {
      console.error(error);
      triggerToast(`Gagal: ${error.message}`, true);
    } finally {
      setIsSlicing(false);
    }
  };

  const handleDownloadSlide = (slide) => {
    const a = document.createElement('a');
    a.href = slide.dataUrl;
    a.download = `${slide.label.replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadAllSlides = () => {
    slicedImages.forEach((slide, i) => {
      setTimeout(() => handleDownloadSlide(slide), i * 200);
    });
    triggerToast(`Downloading ${slicedImages.length} slides...`);
  };

  // Step 1 → Step 2: Generate prompts
  const handleGeneratePrompts = async () => {
    if (!allFilesUploaded) {
      triggerToast('Upload semua 3 file terlebih dahulu!', true);
      return;
    }

    // Auto-detect slide count from carousel.md
    console.log("CarouselStudio: fileContents keys:", Object.keys(fileContents));
    console.log("CarouselStudio: carousel_md content length:", fileContents.carousel_md?.length);
    console.log("CarouselStudio: carousel_md snippet:", fileContents.carousel_md ? fileContents.carousel_md.substring(0, 200) : "EMPTY");
    
    const detectedCount = detectSlideCount(fileContents.carousel_md);
    console.log("CarouselStudio: Detected Slide Count:", detectedCount);
    if (detectedCount > 0) {
      setSliceCount(detectedCount);
      // Pre-calculate grid (will refine when image dimensions are known)
      const { rows, cols } = calculateGrid(detectedCount, 1024, 1024);
      setGridRows(rows);
      setGridCols(cols);
      
      // Auto-set optimal custom size (passing detectedCount to bypass state async delay)
      const custom = getCustomGridSize(detectedCount);
      console.log("CarouselStudio: Calculated custom grid dimensions:", custom);
      if (!custom.isStandard) {
        setImageSize(`${custom.width}x${custom.height}`);
      } else {
        setImageSize('1024x1024');
      }
    }

    setIsLoading(true);
    setLoadingStep(`Mengirim file ke ${promptModel} untuk generate 3 varian prompt...`);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-prompts',
          model: promptModel,
          readme_md: fileContents.readme_md,
          carousel_md: fileContents.carousel_md,
          design_brief_md: fileContents.design_brief_md,
          instruction: instructionText,
        }),
      });

      if (!response.ok) throw new Error(`HTTP Error ${response.status}`);

      setLoadingStep('Parsing 3 varian prompt...');
      const data = await response.json();

      if (!data.success || !data.prompts) {
        throw new Error('Response tidak valid dari n8n workflow.');
      }

      setPrompts(data.prompts);
      setEditedPrompts(data.prompts.map(p => p.text));
      setSelectedPromptIdx(0);
      setIsLoading(false);
      setStep(2);
      triggerToast(`${data.prompts.length} varian prompt berhasil di-generate!`);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      triggerToast(`Gagal generate prompt: ${error.message}`, true);
    }
  };

  // Step 2 → Step 3/4: Generate image
  const handleGenerateImage = async () => {
    const selectedPrompt = editedPrompts[selectedPromptIdx];
    if (!selectedPrompt?.trim()) {
      triggerToast('Prompt tidak boleh kosong!', true);
      return;
    }

    // Auto-calculate optimal layout spec to insert into prompt
    const custom = getCustomGridSize();
    const layoutSpec = `\n\n[Layout Specifications: The image must be a grid of exactly ${sliceCount} slides, arranged in a grid of ${gridCols} columns and ${gridRows} rows. The total canvas aspect ratio is ${custom.ratioText} (resolution ${imageSize}). Each individual slide panel is exactly a vertical 4:5 aspect ratio. There must be NO borders, NO margins, NO frames, NO padding, and NO gutters between the slides. They must touch edge-to-edge seamlessly. Branding Guideline: Write the brand name exactly as "JARIPOS" in all-uppercase letters. Do NOT generate or draw any brand logo, icon logo, or graphic symbol logo; render only the plain text "JARIPOS" in clean minimalist typography.]`;

    const finalPrompt = selectedPrompt.trim() + layoutSpec;

    setIsLoading(true);
    setStep(3);
    setLoadingStep('Generating images with gpt-image-2...');
    setResultData(null);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate-image',
          prompt: finalPrompt,
          size: imageSize,
          quality: imageQuality,
          n: imageCount,
        }),
      });

      if (!response.ok) throw new Error(`HTTP Error ${response.status}`);

      setLoadingStep('Uploading ke Google Drive...');
      const data = await response.json();

      if (!data.success) {
        throw new Error('Response tidak valid dari n8n workflow.');
      }

      setResultData({
        ...data,
        variant_label: VARIANT_STYLES[selectedPromptIdx]?.label || 'Custom',
      });
      setIsLoading(false);
      setStep(4);
      triggerToast(`${data.images?.length || 1} gambar berhasil di-generate!`);
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      setStep(2);
      triggerToast(`Gagal generate image: ${error.message}`, true);
    }
  };

  const handleCopyPrompt = (idx) => {
    navigator.clipboard.writeText(editedPrompts[idx]);
    setCopiedIdx(idx);
    triggerToast('Prompt copied to clipboard!');
    setTimeout(() => setCopiedIdx(-1), 2000);
  };

  const handleDownload = (imgData, idx) => {
    const src = imgData.image_b64
      ? `data:image/png;base64,${imgData.image_b64}`
      : imgData.image_url;
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = imgData.drive_file_name || `carousel_v${idx + 1}_${new Date().toISOString().split('T')[0]}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const getImgSrc = (imgData) => {
    if (imgData.image_b64) return `data:image/png;base64,${imgData.image_b64}`;
    if (imgData.image_url) return imgData.image_url;
    return null;
  };

  const handleBackToPrompts = () => {
    setStep(2);
    setResultData(null);
  };

  const handleStartOver = () => {
    setStep(1);
    setPrompts([]);
    setEditedPrompts([]);
    setResultData(null);
    setSlicedImages([]);
    setSliceCount(0);
    setGridRows(0);
    setGridCols(0);
    setOuterMarginTop(0);
    setOuterMarginRight(0);
    setOuterMarginBottom(0);
    setOuterMarginLeft(0);
    setGutterX(0);
    setGutterY(0);
    setInnerCropPadding(0);
    setPromptModel('gpt-5.4');
    setCustomModel('gpt-5');
    setFiles({ readme_md: null, carousel_md: null, design_brief_md: null });
    setFileContents({ readme_md: '', carousel_md: '', design_brief_md: '' });
  };

  // Update grid when slide count changes
  const handleSliceCountChange = (newCount) => {
    setSliceCount(newCount);
    if (newCount > 0) {
      const [w, h] = imageSize.split('x').map(Number);
      const { rows, cols } = calculateGrid(newCount, w, h);
      setGridRows(rows);
      setGridCols(cols);
    }
  };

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

      {/* Fullscreen Modal */}
      {fullscreenSrc && (
        <div className="fullscreen-overlay" onClick={() => setFullscreenSrc(null)}>
          <img src={fullscreenSrc} alt="Fullscreen preview" className="fullscreen-image" />
          <button className="fullscreen-close" onClick={() => setFullscreenSrc(null)}>✕</button>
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
        <div className="app-title-badge" style={{ background: 'rgba(139, 92, 246, 0.1)', borderColor: 'rgba(139, 92, 246, 0.25)', color: '#a78bfa' }}>
          <Palette size={12} style={{ verticalAlign: '-1px', marginRight: '0.3rem' }} />
          Carousel Studio
        </div>
        <h1 className="app-title">Carousel Studio</h1>
        <p className="app-subtitle">
          Upload 3 file → generate 3 varian prompt → pilih & edit → generate gambar → upload ke Drive
        </p>

        {/* Step Indicator */}
        <div className="cs-step-indicator">
          {['Upload Files', 'Select Prompt', 'Generate', 'Result', 'Split Slides'].map((label, i) => (
            <div key={i} className={`cs-step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'done' : ''}`}>
              <div className="cs-step-number">{step > i + 1 ? '✓' : i + 1}</div>
              <span className="cs-step-label">{label}</span>
            </div>
          ))}
        </div>
      </header>

      {/* Settings Accordion (visible on steps 1 and 2) */}
      {(step === 1 || step === 2) && (
        <div className="cs-settings-bar">
          <div className="config-trigger" onClick={() => setShowConfig(!showConfig)}>
            <span><Settings size={14} style={{ verticalAlign: '-2px', marginRight: '0.4rem' }} />Pengaturan Webhook</span>
            {showConfig ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </div>
          {showConfig && (
            <div className="form-group" style={{ padding: '0 0.25rem 0.5rem' }}>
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
        </div>
      )}

      {/* ===== STEP 1: Upload Files ===== */}
      {step === 1 && !isLoading && (
        <section className="cs-step-section">
          <div className="glass-card">
            <h2 className="form-title">
              <Upload size={18} />
              Upload 3 Source Files
            </h2>

            <div className="cs-file-grid">
              {FILE_SLOTS.map(slot => {
                const IconComp = slot.icon;
                const hasFile = files[slot.key] !== null;
                const isDragOver = dragOverKey === slot.key;

                return (
                  <div
                    key={slot.key}
                    className={`cs-dropzone ${hasFile ? 'has-file' : ''} ${isDragOver ? 'drag-over' : ''}`}
                    onDrop={(e) => handleFileDrop(e, slot.key)}
                    onDragOver={(e) => handleDragOver(e, slot.key)}
                    onDragLeave={handleDragLeave}
                  >
                    {hasFile ? (
                      <div className="cs-file-loaded">
                        <div className="cs-file-loaded-header">
                          <div className="cs-file-icon-badge">
                            <CheckCircle2 size={16} />
                          </div>
                          <div className="cs-file-info">
                            <span className="cs-file-name">{files[slot.key].name}</span>
                            <span className="cs-file-meta">
                              {(files[slot.key].size / 1024).toFixed(1)} KB
                            </span>
                          </div>
                          <button className="cs-file-remove" onClick={() => removeFile(slot.key)} title="Remove file">
                            <X size={14} />
                          </button>
                        </div>
                        <button
                          className="cs-file-preview-toggle"
                          onClick={() => setExpandedFile(expandedFile === slot.key ? null : slot.key)}
                        >
                          {expandedFile === slot.key ? <EyeOff size={13} /> : <Eye size={13} />}
                          {expandedFile === slot.key ? 'Hide Preview' : 'Preview'}
                        </button>
                        {expandedFile === slot.key && (
                          <div className="cs-file-preview-content">
                            {fileContents[slot.key].substring(0, 1500)}
                            {fileContents[slot.key].length > 1500 && '\n\n... (truncated)'}
                          </div>
                        )}
                      </div>
                    ) : (
                      <label className="cs-dropzone-label">
                        <IconComp size={24} strokeWidth={1.5} />
                        <span className="cs-dropzone-title">{slot.label}</span>
                        <span className="cs-dropzone-desc">{slot.description}</span>
                        <span className="cs-dropzone-hint">Drag & drop or click to browse</span>
                        <input
                          type="file"
                          accept=".md,.txt,.markdown"
                          style={{ display: 'none' }}
                          onChange={(e) => handleFileSelect(slot.key, e.target.files[0])}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              className="btn-primary"
              disabled={!allFilesUploaded}
              onClick={handleGeneratePrompts}
              style={{ marginTop: '1.5rem' }}
            >
              <Sparkles size={20} />
              Generate 3 Varian Prompt
            </button>

            {!allFilesUploaded && (
              <p className="cs-hint-text">
                Upload ketiga file untuk melanjutkan ({Object.values(files).filter(f => f).length}/3 files loaded)
              </p>
            )}
          </div>
        </section>
      )}

      {/* ===== STEP 2: Review & Select Prompt ===== */}
      {step === 2 && !isLoading && (
        <section className="cs-step-section">
          <div className="cs-prompt-variants">
            {prompts.map((prompt, idx) => {
              const style = VARIANT_STYLES[idx] || VARIANT_STYLES[0];
              const isSelected = selectedPromptIdx === idx;

              return (
                <div
                  key={idx}
                  className={`cs-prompt-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedPromptIdx(idx)}
                  style={isSelected ? { borderColor: style.border, boxShadow: `0 0 20px ${style.bg}` } : {}}
                >
                  <div className="cs-prompt-card-header">
                    <div className="cs-prompt-badge" style={{ background: style.bg, color: style.color, borderColor: style.border }}>
                      {style.label}
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <button
                        className="prompt-card-toggle"
                        onClick={(e) => { e.stopPropagation(); handleCopyPrompt(idx); }}
                        title="Copy prompt"
                      >
                        {copiedIdx === idx ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                      <div className={`cs-radio ${isSelected ? 'checked' : ''}`} style={isSelected ? { borderColor: style.color, background: style.bg } : {}}>
                        {isSelected && <div className="cs-radio-dot" style={{ background: style.color }} />}
                      </div>
                    </div>
                  </div>
                  <p className="cs-prompt-desc">{style.desc}</p>

                  {isSelected ? (
                    <textarea
                      className="cs-prompt-editor"
                      value={editedPrompts[idx]}
                      onChange={(e) => {
                        const updated = [...editedPrompts];
                        updated[idx] = e.target.value;
                        setEditedPrompts(updated);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      rows={10}
                    />
                  ) : (
                    <p className="cs-prompt-preview">{prompt.text.substring(0, 300)}...</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Image Options */}
          <div className="glass-card" style={{ marginTop: '1.25rem' }}>
            <h2 className="form-title" style={{ fontSize: '1.1rem' }}>
              <Image size={16} />
              Image Settings
            </h2>

            <div className="option-row">
              <div className="option-group">
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Ukuran</label>
                <div className="pill-group">
                  {['1024x1024', '1792x1024', '1024x1792', '1280x1024', '1536x1024', '1024x1536'].map(size => (
                    <button
                      key={size}
                      type="button"
                      className={`pill ${imageSize === size ? 'active' : ''}`}
                      onClick={() => setImageSize(size)}
                    >
                      {size === '1024x1024' ? '1:1' :
                       size === '1792x1024' ? '16:9' :
                       size === '1024x1792' ? '9:16' :
                       size === '1280x1024' ? '5:4' :
                       size === '1536x1024' ? '3:2' : '2:3'}
                    </button>
                  ))}
                  {/* Render dynamic Custom option if not a standard ratio */}
                  {!['1024x1024', '1792x1024', '1024x1792', '1280x1024', '1536x1024', '1024x1536'].includes(imageSize) && (
                    <button
                      type="button"
                      className="pill active"
                      style={{ background: 'rgba(139, 92, 246, 0.25)', borderColor: 'var(--accent-purple)' }}
                    >
                      Custom ({getCustomGridSize().ratioText} - {imageSize})
                    </button>
                  )}
                </div>
                {sliceCount > 0 && (
                  <div className="cs-size-recommendation" style={{ fontSize: '0.72rem', color: 'var(--accent-purple)', marginTop: '0.5rem', fontStyle: 'italic' }}>
                    {getRecommendedSizeText()}
                  </div>
                )}
              </div>

              <div className="option-group">
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Kualitas</label>
                <div className="pill-group">
                  {['low', 'medium', 'high', 'auto'].map(q => (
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

              <div className="option-group">
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Jumlah Gambar</label>
                <div className="pill-group">
                  {[1, 2, 3].map(n => (
                    <button
                      key={n}
                      type="button"
                      className={`pill ${imageCount === n ? 'active' : ''}`}
                      onClick={() => setImageCount(n)}
                    >
                      {n} {n === 1 ? 'image' : 'images'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button className="btn-primary" onClick={handleGenerateImage}>
              <Zap size={20} />
              Generate {imageCount} Image{imageCount > 1 ? 's' : ''} — {VARIANT_STYLES[selectedPromptIdx]?.label || 'Selected'} Variant
            </button>
          </div>

          {/* Back button */}
          <button className="btn-secondary" style={{ marginTop: '1rem' }} onClick={() => setStep(1)}>
            <ArrowLeft size={15} />
            Kembali ke Upload
          </button>
        </section>
      )}

      {/* ===== STEP 3: Loading ===== */}
      {isLoading && (
        <div className="loading-state">
          <div className="spinner-ring"></div>
          <p className="loading-text">
            {step === 3 ? 'Generating Images' : 'Generating Prompts'}
          </p>
          <p className="loading-sub">{loadingStep}</p>
          <div className="loading-timer">
            <Clock size={14} />
            {formatTime(elapsedTime)}
          </div>
        </div>
      )}

      {/* ===== STEP 4: Result ===== */}
      {step === 4 && !isLoading && resultData && (
        <section className="cs-step-section">
          <div className="result-section">
            {/* Header */}
            <div className="result-header">
              <h3 className="result-title">
                Hasil Generate — {resultData.variant_label}
              </h3>
              <div className="result-actions">
                <button onClick={handleBackToPrompts} className="btn-secondary">
                  <ArrowLeft size={15} />
                  Pilih Prompt Lain
                </button>
                <button onClick={handleStartOver} className="btn-secondary">
                  <RotateCcw size={15} />
                  Mulai Baru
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
                <span className="info-divider">•</span>
                <span>{resultData.images?.length || 0} images</span>
              </div>
            )}

            {/* Images Grid */}
            <div className="cs-images-grid">
              {resultData.images?.map((imgData, idx) => {
                const src = getImgSrc(imgData);
                return (
                  <div key={idx} className="cs-image-card">
                    <div className="cs-image-card-header">
                      <span className="cs-image-label">Image {idx + 1}</span>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        {src && (
                          <>
                            <button
                              className="prompt-card-toggle"
                              onClick={() => setFullscreenSrc(src)}
                              title="Fullscreen"
                            >
                              <Maximize2 size={14} />
                            </button>
                            <button
                              className="prompt-card-toggle"
                              onClick={() => handleDownload(imgData, idx)}
                              title="Download"
                            >
                              <Download size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="image-preview-wrapper" style={{ aspectRatio: imageSize.replace('x', ' / ') }}>
                      {src ? (
                        <img
                          src={src}
                          alt={`Generated image ${idx + 1}`}
                          onClick={() => setFullscreenSrc(src)}
                          style={{ cursor: 'pointer' }}
                        />
                      ) : (
                        <div className="image-loading-shimmer" style={{ aspectRatio: imageSize.replace('x', ' / ') }}>
                          <Image size={36} strokeWidth={1} />
                          <span>Image tidak tersedia</span>
                        </div>
                      )}
                    </div>

                    {/* Drive Link */}
                    {imgData.drive_link && (
                      <div className="drive-info" style={{ marginTop: '0.75rem' }}>
                        <HardDrive size={14} style={{ flexShrink: 0 }} />
                        <span>
                          <a href={imgData.drive_link} target="_blank" rel="noopener noreferrer">
                            {imgData.drive_file_name || 'Open in Drive'} <ExternalLink size={11} style={{ verticalAlign: '-1px' }} />
                          </a>
                        </span>
                      </div>
                    )}

                    {/* Slice Button */}
                    {src && (
                      <button
                        className="btn-slice"
                        onClick={() => handleSliceImage(idx)}
                        disabled={isSlicing || sliceCount <= 0}
                      >
                        <Scissors size={15} />
                        {isSlicing && slicingImageIdx === idx ? 'Memotong...' : `Potong Menjadi ${sliceCount || '?'} Slide`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Slicer Config */}
            <div className="glass-card" style={{ marginTop: '1rem' }}>
              <h2 className="form-title" style={{ fontSize: '1rem' }}>
                <Scissors size={16} />
                Image Slicer Settings
              </h2>
              <div className="option-row">
                <div className="option-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>
                    Jumlah Slide
                    {sliceCount > 0 && fileContents.carousel_md && (
                      <span style={{ color: 'var(--accent-green)', fontSize: '0.7rem', marginLeft: '0.5rem' }}>
                        (auto-detected from carousel.md)
                      </span>
                    )}
                  </label>
                  <div className="pill-group">
                    {[4, 5, 6, 7, 8, 9, 10, 12].map(n => (
                      <button
                        key={n}
                        type="button"
                        className={`pill ${sliceCount === n ? 'active' : ''}`}
                        onClick={() => handleSliceCountChange(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <label className="form-label" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 0 }}>Custom:</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      className="form-input"
                      style={{ width: '80px', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                      value={sliceCount || ''}
                      onChange={(e) => handleSliceCountChange(parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="option-group">
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>
                    <Grid3x3 size={13} style={{ verticalAlign: '-2px', marginRight: '0.3rem' }} />
                    Grid Layout
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Cols:</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        className="form-input"
                        style={{ width: '60px', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                        value={gridCols || ''}
                        onChange={(e) => setGridCols(parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>×</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rows:</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        className="form-input"
                        style={{ width: '60px', padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                        value={gridRows || ''}
                        onChange={(e) => setGridRows(parseInt(e.target.value) || 0)}
                      />
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      = {gridRows * gridCols} cells
                      {gridRows * gridCols < sliceCount && sliceCount > 0 && (
                        <span style={{ color: '#ef4444', marginLeft: '0.3rem' }}>⚠ kurang dari {sliceCount} slide</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="option-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={forceInstagramRatio}
                      onChange={(e) => setForceInstagramRatio(e.target.checked)}
                      style={{ cursor: 'pointer' }}
                    />
                    Optimasi Aspek Rasio Instagram 4:5
                  </label>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginLeft: '1.45rem', display: 'block', lineHeight: '1.4' }}>
                    Otomatis crop center dengan rasio pas 4:5 (Instagram Portrait) & memotong bagian tepi canvas yang berlebih.
                  </span>
                </div>
              </div>

              {/* Gutter & Padding Adjustment Sliders */}
              <div className="option-row" style={{ marginTop: '1.25rem', borderTop: '1px dashed var(--border-color)', paddingTop: '1rem', gap: '1rem' }}>
                <div className="option-group" style={{ flex: '2', minWidth: '280px' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    Margin Luar Canvas (Atas, Kanan, Bawah, Kiri)
                  </label>
                  <div className="margin-grid-container" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    {/* Top Margin */}
                    <div className="margin-input-box" style={{ background: 'rgba(255,255,255,0.02)', padding: '0.4rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <label className="form-label" style={{ fontSize: '0.72rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                        <span>Atas (Top)</span>
                        <span style={{ color: 'var(--accent-purple)' }}>{outerMarginTop}px</span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={outerMarginTop}
                        onChange={(e) => setOuterMarginTop(parseInt(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
                      />
                    </div>

                    {/* Right Margin */}
                    <div className="margin-input-box" style={{ background: 'rgba(255,255,255,0.02)', padding: '0.4rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <label className="form-label" style={{ fontSize: '0.72rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                        <span>Kanan (Right)</span>
                        <span style={{ color: 'var(--accent-purple)' }}>{outerMarginRight}px</span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={outerMarginRight}
                        onChange={(e) => setOuterMarginRight(parseInt(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
                      />
                    </div>

                    {/* Bottom Margin */}
                    <div className="margin-input-box" style={{ background: 'rgba(255,255,255,0.02)', padding: '0.4rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <label className="form-label" style={{ fontSize: '0.72rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                        <span>Bawah (Bottom)</span>
                        <span style={{ color: 'var(--accent-purple)' }}>{outerMarginBottom}px</span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={outerMarginBottom}
                        onChange={(e) => setOuterMarginBottom(parseInt(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
                      />
                    </div>

                    {/* Left Margin */}
                    <div className="margin-input-box" style={{ background: 'rgba(255,255,255,0.02)', padding: '0.4rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <label className="form-label" style={{ fontSize: '0.72rem', display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                        <span>Kiri (Left)</span>
                        <span style={{ color: 'var(--accent-purple)' }}>{outerMarginLeft}px</span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={outerMarginLeft}
                        onChange={(e) => setOuterMarginLeft(parseInt(e.target.value))}
                        style={{ width: '100%', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="option-group" style={{ minWidth: '130px' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Celah Antar Slide (Gutter)</span>
                    <span style={{ color: 'var(--accent-purple)' }}>{gutterX}px</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    step="1"
                    value={gutterX}
                    onChange={(e) => {
                      setGutterX(parseInt(e.target.value));
                      setGutterY(parseInt(e.target.value));
                    }}
                    style={{ width: '100%', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Celah antar slide horizontal & vertikal (default 10px)</span>
                </div>

                <div className="option-group" style={{ minWidth: '130px' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Crop Padding Dalam</span>
                    <span style={{ color: 'var(--accent-purple)' }}>{innerCropPadding}px</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="1"
                    value={innerCropPadding}
                    onChange={(e) => setInnerCropPadding(parseInt(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Mencukur border/sudut rounded tiap slide (default 5px)</span>
                </div>
              </div>
            </div>

            {/* Prompt Used */}
            {resultData.prompt_used && (
              <div className="prompt-card">
                <div className="prompt-card-header">
                  <span className="prompt-card-label">
                    <Sparkles size={13} />
                    Prompt yang Digunakan ({resultData.variant_label})
                  </span>
                  <button
                    className="prompt-card-toggle"
                    onClick={() => {
                      navigator.clipboard.writeText(resultData.prompt_used);
                      triggerToast('Prompt copied!');
                    }}
                    title="Copy prompt"
                  >
                    <Copy size={14} />
                  </button>
                </div>
                <p className="prompt-text">{resultData.prompt_used}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== STEP 5: Sliced Slides ===== */}
      {step === 5 && slicedImages.length > 0 && (
        <section className="cs-step-section">
          <div className="result-section">
            {/* Header */}
            <div className="result-header">
              <h3 className="result-title">
                <Scissors size={18} style={{ verticalAlign: '-3px', marginRight: '0.4rem' }} />
                {slicedImages.length} Slide Terpotong
              </h3>
              <div className="result-actions">
                <button onClick={handleDownloadAllSlides} className="btn-secondary glow-btn">
                  <Download size={15} />
                  Download All ({slicedImages.length})
                </button>
                <button onClick={() => { setStep(4); setSlicedImages([]); }} className="btn-secondary">
                  <ArrowLeft size={15} />
                  Kembali ke Result
                </button>
                <button onClick={handleStartOver} className="btn-secondary">
                  <RotateCcw size={15} />
                  Mulai Baru
                </button>
              </div>
            </div>

            {/* Grid Info */}
            <div className="generation-info">
              <Grid3x3 size={14} />
              <span>Grid: {gridCols}×{gridRows}</span>
              <span className="info-divider">•</span>
              <span>{slicedImages.length} slides</span>
              <span className="info-divider">•</span>
              <span>{slicedImages[0]?.width}×{slicedImages[0]?.height}px per slide</span>
            </div>

            {/* Slides Grid */}
            <div className="cs-slides-grid">
              {slicedImages.map((slide) => (
                <div key={slide.index} className="cs-slide-card">
                  <div className="cs-slide-card-header">
                    <span className="cs-slide-number">{slide.label}</span>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      <button
                        className="prompt-card-toggle"
                        onClick={() => setFullscreenSrc(slide.dataUrl)}
                        title="Fullscreen"
                      >
                        <Maximize2 size={13} />
                      </button>
                      <button
                        className="prompt-card-toggle"
                        onClick={() => handleDownloadSlide(slide)}
                        title="Download slide"
                      >
                        <Download size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="cs-slide-preview">
                    <img
                      src={slide.dataUrl}
                      alt={slide.label}
                      onClick={() => setFullscreenSrc(slide.dataUrl)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default CarouselStudio;
