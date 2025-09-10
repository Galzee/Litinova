// Reader Module - Advanced Book Reader with Translation
class BookReader {
  constructor() {
    this.currentBook = null;
    this.currentContent = '';
    this.originalContent = '';
    this.isTranslated = false;
    this.fontSize = 16;
    this.isDarkMode = false;
    this.currentPage = 1;
    this.totalPages = 1;
    this.charsPerPage = 8000; // Increased for more content per page
    // Lazy paging data (compute only what's needed per page)
    this.words = [];
    this.wordsPerPage = Math.floor(this.charsPerPage / 5); // Better ratio for readable pages
    // Per-page translation cache
    this.translatedPages = new Map();
    this.isTranslating = false;
    // Content caching for faster loading
    this.contentCache = new Map();
    this.bookmarks = JSON.parse(localStorage.getItem('bookmarks') || '[]');
    this.readingHistory = JSON.parse(localStorage.getItem('readingHistory') || '[]');
    this.readingProgress = JSON.parse(localStorage.getItem('readingProgress') || '{}');
    
    this.initializeElements();
    this.bindEvents();
  }

  initializeElements() {
    this.modal = document.getElementById('readerModal');
    this.backdrop = document.getElementById('readerBackdrop');
    this.titleEl = document.getElementById('readerTitle');
    this.contentEl = document.getElementById('readerContent');
    this.loadingEl = document.getElementById('readerLoading');
    this.epubContainer = document.getElementById('epubContainer');
    
    // Control buttons
    this.fontMinusBtn = document.getElementById('fontMinus');
    this.fontPlusBtn = document.getElementById('fontPlus');
    this.themeBtn = document.getElementById('toggleTheme');
    this.translateBtn = document.getElementById('translateToggle');
    this.closeBtn = document.getElementById('closeReader');
    this.bookmarkBtn = document.getElementById('bookmarkToggle');
    this.prevPageBtn = document.getElementById('prevPage');
    this.nextPageBtn = document.getElementById('nextPage');
    this.pageInfo = document.getElementById('pageInfo');
  }

  bindEvents() {
    this.fontMinusBtn?.addEventListener('click', () => this.adjustFontSize(-2));
    this.fontPlusBtn?.addEventListener('click', () => this.adjustFontSize(2));
    this.themeBtn?.addEventListener('click', () => this.toggleTheme());
    this.translateBtn?.addEventListener('click', () => this.toggleTranslation());
    this.closeBtn?.addEventListener('click', () => this.close());
    this.backdrop?.addEventListener('click', () => this.close());
    this.bookmarkBtn?.addEventListener('click', () => this.toggleBookmark());
    this.prevPageBtn?.addEventListener('click', () => this.goToPage(this.currentPage - 1));
    this.nextPageBtn?.addEventListener('click', () => this.goToPage(this.currentPage + 1));
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (this.modal.style.display === 'block') {
        if (e.key === 'Escape') this.close();
        if (e.key === 'ArrowLeft') this.goToPage(this.currentPage - 1);
        if (e.key === 'ArrowRight') this.goToPage(this.currentPage + 1);
        if (e.ctrlKey && e.key === 'b') this.toggleBookmark();
        if (e.ctrlKey && e.key === 'd') this.toggleTheme();
      }
    });
  }

  async open(bookId, title) {
    try {
      this.currentBook = { id: bookId, title };
      
      // Show modal immediately for better UX
      if (this.titleEl) this.titleEl.textContent = title;
      if (this.modal) {
        this.modal.style.display = 'block';
        console.log('Modal displayed');
      }
      if (this.backdrop) {
        this.backdrop.style.display = 'block';
        console.log('Backdrop displayed');
      }
      document.body.style.overflow = 'hidden';
    
      this.showLoading(true);
      this.addToHistory(bookId, title);
    
      // Check cache first for faster loading
      const cachedContent = this.getCachedContent(bookId);
      if (cachedContent) {
        console.log('Loading from cache:', bookId);
        this.currentContent = cachedContent;
        this.originalContent = cachedContent;
        this.processContent();
        this.loadProgress();
        this.updateBookmarkButton();
        this.showLoading(false);
        return;
      }
    
      try {
        // Fetch from Project Gutenberg with timeout
        console.log(`Fetching book from Project Gutenberg API: ${bookId}`);
        const book = await this.fetchBookDetailsWithTimeout(bookId, 10000);
        const content = await this.fetchBookContentOptimized(book.formats);
        
        if (content && content.trim().length > 0) {
          console.log(`Successfully fetched content: ${content.length} characters`);
          this.originalContent = content;
          this.currentContent = content;
          this.cacheContent(bookId, content);
          this.processContent();
          this.loadProgress();
          this.updateBookmarkButton();
          this.showLoading(false);
        } else {
          throw new Error('No readable content found or content is empty');
        }
      } catch (error) {
        console.error('Error loading book:', error);
        this.showError(`Gagal memuat konten buku "${title}". Error: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in open:', error);
      this.showError('Gagal membuka buku.');
    }
  }
  async fetchBookDetailsWithTimeout(bookId, timeout = 5000) {
    try {
      console.log(`Fetching book details for ID: ${bookId}`);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const response = await fetch(`https://gutendex.com/books/${bookId}`, {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.status === 404) {
        throw new Error('Buku tidak ditemukan di Project Gutenberg.');
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Gagal mengambil detail buku.`);
      }
      
      const bookData = await response.json();
      console.log('Book details fetched:', bookData.title);
      return bookData;
    } catch (error) {
      console.error('Error fetching book details:', error);
      throw error;
    }
  }

  // Keep old method for compatibility
  async fetchBookDetails(bookId) {
    return this.fetchBookDetailsWithTimeout(bookId, 5000);
  }

  async fetchBookContentOptimized(formats) {
    console.log('Available formats:', Object.keys(formats));
    
    // Prioritize fastest and most reliable formats
    const formatPreference = [
      'text/plain; charset=utf-8',
      'text/plain',
      'text/plain; charset=us-ascii',
      'text/html; charset=utf-8',
      'text/html',
      'application/epub+zip'
    ];

    // Try formats sequentially for better error handling
    for (const format of formatPreference) {
      const url = this.findFormatUrl(formats, format);
      if (url) {
        try {
          console.log(`Attempting to fetch format: ${format} from ${url}`);
          const content = await this.fetchWithCORSOptimized(url);
          
          if (content && content.trim().length > 0) {
            console.log(`Successfully fetched ${format}: ${content.length} characters`);
            
            // Process content based on format
            let processedContent = content;
            
            if (typeof content === 'object' && content.contents) {
              processedContent = content.contents;
            }
            
            // Use BookProcessor if available
            if (typeof BookProcessor !== 'undefined') {
              const processed = BookProcessor.processContent(processedContent);
              this.chapters = processed.chapters;
              return processed.content;
            } else {
              return this.cleanContent(processedContent, format.includes('html'));
            }
          }
        } catch (error) {
          console.warn(`Failed to fetch ${format}:`, error.message);
          continue; // Try next format
        }
      }
    }

    throw new Error('No readable content found in any available format');
  }

  // Keep old method for compatibility
  async fetchBookContent(formats) {
    return this.fetchBookContentOptimized(formats);
  }

  findFormatUrl(formats, mimeType) {
    const targetType = mimeType.split(';')[0].toLowerCase();
    
    // Direct key match first (exact match)
    if (formats[mimeType]) {
      console.log(`Found exact match for ${mimeType}`);
      return formats[mimeType];
    }
    
    // Search for partial matches with charset variations
    for (const [key, value] of Object.entries(formats)) {
      const keyType = key.split(';')[0].toLowerCase();
      if (keyType === targetType) {
        console.log(`Found partial match: ${key} for ${mimeType}`);
        return value;
      }
    }
    
    // Search through all format keys for broader matches
    for (const [key, value] of Object.entries(formats)) {
      if (key.toLowerCase().includes(targetType)) {
        console.log(`Found broad match: ${key} for ${mimeType}`);
        return value;
      }
    }
    
    // Special fallback for text formats
    if (targetType.includes('text')) {
      for (const [key, value] of Object.entries(formats)) {
        const lowerKey = key.toLowerCase();
        if (lowerKey.includes('text') || lowerKey.includes('txt') || lowerKey.includes('plain')) {
          console.log(`Found text fallback: ${key} for ${mimeType}`);
          return value;
        }
      }
    }
    
    console.log(`No format found for ${mimeType}`);
    return null;
  }

  async fetchWithCORSOptimized(url) {
    console.log('Fetching content from URL:', url);
    
    const proxies = [
      'https://api.allorigins.win/get?url=',
      'https://api.codetabs.com/v1/proxy?quest=',
      'https://corsproxy.io/?',
      '' // Direct fetch as fallback
    ];
    
    for (const proxy of proxies) {
      try {
        const fullUrl = proxy ? proxy + encodeURIComponent(url) : url;
        console.log(`Attempting to fetch from: ${fullUrl}`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
        
        const response = await fetch(fullUrl, {
          method: 'GET',
          headers: {
            'Accept': 'text/plain,text/html,application/json,*/*',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const text = await response.text();
        
        // Handle different proxy response formats
        if (proxy.includes('allorigins')) {
          try {
            const json = JSON.parse(text);
            if (json.contents) {
              console.log(`Successfully fetched content via ${proxy}: ${json.contents.length} characters`);
              return json.contents;
            }
          } catch (parseError) {
            console.warn('Failed to parse allorigins response, using raw text');
          }
        }
        
        if (text && text.trim().length > 0) {
          console.log(`Successfully fetched content: ${text.length} characters`);
          return text;
        }
        
        throw new Error('Empty response received');
        
      } catch (error) {
        console.warn(`Proxy ${proxy || 'direct'} failed:`, error.message);
        continue; // Try next proxy
      }
    }
    
    throw new Error('All proxy attempts failed');
  }

  // Keep old method for compatibility
  async fetchWithCORS(url) {
    return this.fetchWithCORSOptimized(url);
  }

  cleanContent(content, isHtml = false) {
    if (isHtml) {
      // Strip HTML tags but preserve text
      const div = document.createElement('div');
      div.innerHTML = content;
      content = div.textContent || div.innerText || '';
    }
    
    // Remove Project Gutenberg header/footer but preserve structure
    content = content.replace(/^[\s\S]*?\*\*\* START OF.*?\*\*\*\s*/m, '');
    content = content.replace(/\s*\*\*\* END OF.*$/s, '');
    
    // Preserve original book structure - don't remove titles and author info
    // Just clean up excessive whitespace and formatting
    content = content.replace(/\r\n/g, '\n');
    content = content.replace(/\n{4,}/g, '\n\n\n'); // Max 3 line breaks
    
    // Enhanced chapter detection for better structure
    content = content.replace(/^(CHAPTER\s+[IVXLCDM0-9]+)[\.\s]*(.*)$/gmi, (match, chapterNum, title) => {
      return `\n\n<h2 class="chapter-title">${chapterNum}${title ? ': ' + title.trim() : ''}</h2>\n\n`;
    });
    
    // Handle Act/Scene structure for plays
    content = content.replace(/^(ACT\s+[IVXLCDM0-9]+)[\.\s]*(.*)$/gmi, (match, actNum, title) => {
      return `\n\n<h1 class="act-title">${actNum}${title ? ': ' + title.trim() : ''}</h1>\n\n`;
    });
    
    content = content.replace(/^(SCENE\s+[IVXLCDM0-9]+)[\.\s]*(.*)$/gmi, (match, sceneNum, title) => {
      return `\n\n<h3 class="scene-title">${sceneNum}${title ? ': ' + title.trim() : ''}</h3>\n\n`;
    });
    
    // Handle book/part divisions
    content = content.replace(/^(BOOK\s+[IVXLCDM0-9]+|PART\s+[IVXLCDM0-9]+)[\.\s]*(.*)$/gmi, (match, partNum, title) => {
      return `\n\n<h1 class="part-title">${partNum}${title ? ': ' + title.trim() : ''}</h1>\n\n`;
    });
    
    // Preserve character names in plays (ALL CAPS at start of line)
    content = content.replace(/^([A-Z][A-Z\s]{2,}[A-Z])[\.\:]?\s*$/gm, (match, name) => {
      if (name.length < 30) { // Likely a character name, not a title
        return `\n<div class="character-name">${name.trim()}</div>\n`;
      }
      return match;
    });
    
    // Handle stage directions in brackets or parentheses
    content = content.replace(/^\s*\[([^\]]+)\]\s*$/gm, '<div class="stage-direction">[$1]</div>');
    content = content.replace(/\(([^)]+)\)/g, '<span class="stage-direction">($1)</span>');
    
    // Preserve poetry structure - detect indented lines
    content = content.replace(/^(\s{4,})(.+)$/gm, (match, indent, text) => {
      const level = Math.min(Math.floor(indent.length / 4), 3);
      return `<div class="poetry-line indent-${level}">${text.trim()}</div>`;
    });
    
    // Handle dialogue formatting
    content = content.replace(/^"([^"]+)"$/gm, '<div class="dialogue">"$1"</div>');
    
    // Clean up but preserve important formatting
    content = content.replace(/^\s*[-=_]{3,}\s*$/gm, '<hr class="section-break">');
    content = content.replace(/^\s*\*\s*\*\s*\*\s*$/gm, '<div class="asterisk-break">* * *</div>');
    
    // Final cleanup
    content = content.trim();
    
    return content;
  }

  processContent() {
    if (!this.currentContent || this.currentContent.trim().length === 0) {
      console.error('No content to process');
      this.showError('Tidak ada konten untuk diproses.');
      return;
    }
    
    console.log(`Processing content (lazy): ${this.currentContent.length} characters`);

    // Build words array once, compute page count without building all pages
    this.words = this.currentContent.split(/\s+/).filter(w => w.length > 0);
    this.wordsPerPage = Math.max(200, Math.floor(this.charsPerPage / 5)); // Increased minimum words per page
    this.totalPages = Math.max(1, Math.ceil(this.words.length / this.wordsPerPage));
    this.currentPage = 1;

    console.log(`Lazy pagination prepared: ${this.totalPages} pages, ~${this.wordsPerPage} words/page`);

    this.displayPage();
  }

  // Deprecated: keep signature if used elsewhere, but avoid building all pages
  paginateContent(content) {
    if (!content || content.trim().length === 0) {
      return ['<div class="alert alert-warning">Konten kosong</div>'];
    }
    // For backward compatibility, compute based on pre-built words list if available
    const total = Math.max(1, Math.ceil((this.words?.length || 0) / this.wordsPerPage));
    return new Array(total).fill('');
  }

  displayPage() {
    if (!this.words || this.words.length === 0) {
      console.log('No content available to display');
      this.showError('Tidak ada konten untuk ditampilkan. Silakan coba memuat ulang buku atau pilih buku lain.');
      return;
    }

    // Compute only the current page slice lazily
    const startIndex = (this.currentPage - 1) * this.wordsPerPage;
    const endIndex = Math.min(this.words.length, startIndex + this.wordsPerPage);
    const pageWords = this.words.slice(startIndex, endIndex);
    const pageContent = pageWords.join(' ');

    console.log(`Displaying page ${this.currentPage}/${this.totalPages}, words: ${pageWords.length}`);
    
    // Check if we need to show translated version
    if (this.isTranslated) {
      this.displayTranslatedPage(pageContent);
    } else {
      this.displayOriginalPage(pageContent);
    }
    
    this.updatePageInfo();
    this.updateNavigationButtons();
    this.saveProgress();
  }

  displayOriginalPage(pageContent) {
    if (this.contentEl) {
      this.contentEl.innerHTML = this.formatContent(pageContent);
      this.contentEl.style.display = 'block';
      
      if (this.loadingEl) {
        this.loadingEl.style.display = 'none';
      }
    }
  }

  async displayTranslatedPage(pageContent) {
    // Translation disabled - show original content instead
    console.log('Translation disabled, showing original content');
    this.displayOriginalPage(pageContent);
  }

  showTranslationLoading(show) {
    if (show) {
      if (this.contentEl) {
        this.contentEl.innerHTML = `
          <div class="d-flex justify-content-center align-items-center py-5" style="min-height: 200px;">
            <div class="text-center">
              <div class="spinner-border text-warning mb-3" role="status" style="width: 3rem; height: 3rem;">
                <span class="visually-hidden">Loading...</span>
              </div>
              <h5 class="text-warning mb-2">Menerjemahkan Halaman ${this.currentPage}</h5>
            </div>
          </div>
        `;
      }
    }
  }

  showTranslationError() {
    // Show a small notification that translation failed
    const notification = document.createElement('div');
    notification.className = 'alert alert-warning alert-dismissible fade show position-fixed';
    notification.style.cssText = 'top: 20px; right: 20px; z-index: 10000; max-width: 300px;';
    notification.innerHTML = `
      <small><i class="bi bi-exclamation-triangle me-1"></i>Terjemahan gagal, menampilkan teks asli</small>
      <button type="button" class="btn-close btn-close-sm" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 3000);
  }

  formatContent(content) {
    if (!content || content.trim().length === 0) {
      return '<div class="alert alert-warning"><i class="bi bi-exclamation-triangle me-2"></i>Konten tidak tersedia.</div>';
    }
    
    // Clean and format content
    const cleanContent = content
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .trim();
    
    // Split into sections and filter empty ones
    const sections = cleanContent.split('\n\n').filter(p => p.trim().length > 0);
    
    if (sections.length === 0) {
      return '<div class="alert alert-info"><i class="bi bi-info-circle me-2"></i>Halaman ini kosong.</div>';
    }
    
    // Format sections with enhanced styling for different content types
    return sections.map(section => {
      const trimmedSection = section.trim();
      
      // Check if it's already formatted HTML
      if (trimmedSection.startsWith('<')) {
        return trimmedSection;
      }
      
      // Handle different content types
      if (trimmedSection.match(/^(CHAPTER|ACT|SCENE|BOOK|PART)\s+/i)) {
        return `<h2 class="text-warning mb-4 mt-4" style="font-family: 'Playfair Display', serif; font-size: 1.5rem; border-bottom: 2px solid #e8b23e; padding-bottom: 0.5rem;">${trimmedSection}</h2>`;
      }
      
      // Character names (all caps, short lines)
      if (trimmedSection.match(/^[A-Z][A-Z\s]{2,}[A-Z]\.?\s*$/) && trimmedSection.length < 30) {
        return `<div class="text-warning fw-bold mb-2 mt-3" style="font-size: 1.1rem; letter-spacing: 1px;">${trimmedSection}</div>`;
      }
      
      // Stage directions
      if (trimmedSection.match(/^\[.*\]$/) || trimmedSection.match(/^\(.*\)$/)) {
        return `<div class="text-muted fst-italic mb-2" style="font-size: 0.9rem; padding-left: 1rem;">${trimmedSection}</div>`;
      }
      
      // Poetry/indented lines
      if (trimmedSection.match(/^\s+/)) {
        return `<div class="mb-2" style="padding-left: 2rem; font-style: italic; line-height: 1.6;">${trimmedSection.replace(/\n/g, '<br>')}</div>`;
      }
      
      // Dialogue (quoted text)
      if (trimmedSection.match(/^".*"$/)) {
        return `<div class="mb-3" style="padding-left: 1rem; border-left: 3px solid #e8b23e; font-style: italic; line-height: 1.7;">${trimmedSection.replace(/\n/g, '<br>')}</div>`;
      }
      
      // Regular paragraphs
      const formattedP = trimmedSection.replace(/\n/g, '<br>');
      return `<p class="mb-3" style="text-align: justify; text-indent: 2rem; line-height: 1.8; color: #fbe9c6;">${formattedP}</p>`;
    }).join('');
  }

  goToPage(pageNum) {
    if (pageNum >= 1 && pageNum <= this.totalPages) {
      this.currentPage = pageNum;
      this.displayPage();
    }
  }

  updatePageInfo() {
    if (this.pageInfo) {
      this.pageInfo.textContent = `Halaman ${this.currentPage} dari ${this.totalPages}`;
    }
  }

  updateNavigationButtons() {
    if (this.prevPageBtn) {
      this.prevPageBtn.disabled = this.currentPage === 1;
    }
    if (this.nextPageBtn) {
      this.nextPageBtn.disabled = this.currentPage === this.totalPages;
    }
  }

  adjustFontSize(delta) {
    this.fontSize = Math.max(12, Math.min(32, this.fontSize + delta));
    this.contentEl.style.fontSize = `${this.fontSize}px`;
    localStorage.setItem('readerFontSize', this.fontSize);
    // Recalculate paging density based on font size and re-render current page lazily
    this.wordsPerPage = Math.max(200, Math.floor(this.charsPerPage / 5) - Math.floor((this.fontSize - 16) * 10));
    this.wordsPerPage = Math.max(150, this.wordsPerPage);
    if (this.words && this.words.length > 0) {
      const oldTotal = this.totalPages;
      this.totalPages = Math.max(1, Math.ceil(this.words.length / this.wordsPerPage));
      // Keep current page within new bounds
      if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
      if (oldTotal !== this.totalPages) this.updatePageInfo();
      this.displayPage();
    }
  }

  toggleTheme() {
    this.isDarkMode = !this.isDarkMode;
    this.modal.classList.toggle('reader-dark', this.isDarkMode);
    this.themeBtn.innerHTML = this.isDarkMode ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon"></i>';
    localStorage.setItem('readerTheme', this.isDarkMode ? 'dark' : 'light');
  }

  async toggleTranslation() {
    // Translation feature temporarily disabled to prevent API errors
    console.log('Translation feature is currently disabled');
    
    // Show notification to user
    const notification = document.createElement('div');
    notification.className = 'alert alert-info alert-dismissible fade show position-fixed';
    notification.style.cssText = 'top: 20px; right: 20px; z-index: 10000; max-width: 350px;';
    notification.innerHTML = `
      <small><i class="bi bi-info-circle me-1"></i>Fitur terjemahan sementara dinonaktifkan untuk meningkatkan performa</small>
      <button type="button" class="btn-close btn-close-sm" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(notification);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 4000);
    
    return;
  }

  async translatePageContent(pageText) {
    // Optimized for single page translation - smaller chunks, faster processing
    const chunks = this.splitIntoChunks(pageText, 300); // Even smaller chunks for better reliability
    const translatedChunks = [];
    
    for (const chunk of chunks) {
      try {
        // Try multiple translation services in order of preference
        let translated = await this.tryTranslationServices(chunk);
        translatedChunks.push(translated);
      } catch (error) {
        console.error('Translation chunk error:', error);
        translatedChunks.push(chunk); // Keep original if all translation services fail
      }
    }
    
    return translatedChunks.join(' ');
  }

  async tryTranslationServices(text) {
    // List of translation services to try (in order of preference)
    const services = [
      () => this.translateWithMyMemory(text),
      () => this.translateWithLibreTranslateProxy(text),
      () => this.translateWithGoogleTranslateProxy(text)
    ];

    for (const service of services) {
      try {
        const result = await service();
        if (result && result.trim() !== text.trim()) {
          return result;
        }
      } catch (error) {
        console.warn('Translation service failed, trying next...', error);
        continue;
      }
    }
    
    // If all services fail, return original text
    return text;
  }

  async translateWithMyMemory(text) {
    try {
      const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|id`);
      if (response.ok) {
        const data = await response.json();
        if (data.responseData && data.responseData.translatedText) {
          return data.responseData.translatedText;
        }
      }
    } catch (error) {
      throw new Error('MyMemory translation failed');
    }
    throw new Error('MyMemory translation failed');
  }

  async translateWithLibreTranslateProxy(text) {
    try {
      // Use a simpler approach - try direct API with different endpoints
      const endpoints = [
        'https://translate.argosopentech.com/translate',
        'https://libretranslate.com/translate'
      ];
      
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              q: text,
              source: 'en',
              target: 'id',
              format: 'text'
            })
          });
          
          if (response.ok) {
            const data = await response.json();
            if (data.translatedText) {
              return data.translatedText;
            }
          }
        } catch (e) {
          continue; // Try next endpoint
        }
      }
    } catch (error) {
      throw new Error('LibreTranslate proxy failed');
    }
    throw new Error('LibreTranslate proxy failed');
  }

  async translateWithGoogleTranslateProxy(text) {
    try {
      // Use Lingva Translate as alternative (Google Translate proxy)
      const response = await fetch(`https://lingva.ml/api/v1/en/id/${encodeURIComponent(text)}`);
      if (response.ok) {
        const data = await response.json();
        if (data.translation) {
          return data.translation;
        }
      }
    } catch (error) {
      // Fallback to another service
      try {
        const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=${encodeURIComponent(text)}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data[0] && data[0][0] && data[0][0][0]) {
            return data[0][0][0];
          }
        }
      } catch (e) {
        throw new Error('Google Translate proxy failed');
      }
    }
    throw new Error('Google Translate proxy failed');
  }

  // Keep old method for backward compatibility
  async translateContent(text) {
    return this.translatePageContent(text);
  }

  async fallbackTranslate(text) {
    // Use the new translation system
    return this.tryTranslationServices(text);
  }

  splitIntoChunks(text, maxLength) {
    const chunks = [];
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    let currentChunk = '';
    
    for (const sentence of sentences) {
      if ((currentChunk + sentence).length <= maxLength) {
        currentChunk += sentence;
      } else {
        if (currentChunk) chunks.push(currentChunk);
        currentChunk = sentence;
      }
    }
    
    if (currentChunk) chunks.push(currentChunk);
    return chunks;
  }

  toggleBookmark() {
    if (!this.currentBook) return;
    
    const bookmarkIndex = this.bookmarks.findIndex(b => 
      b.id === this.currentBook.id && b.page === this.currentPage
    );
    
    if (bookmarkIndex === -1) {
      // Add bookmark
      this.bookmarks.push({
        id: this.currentBook.id,
        title: this.currentBook.title,
        page: this.currentPage,
        timestamp: Date.now()
      });
    } else {
      // Remove bookmark
      this.bookmarks.splice(bookmarkIndex, 1);
    }
    
    localStorage.setItem('bookmarks', JSON.stringify(this.bookmarks));
    this.updateBookmarkButton();
  }

  updateBookmarkButton() {
    if (!this.bookmarkBtn) return;
    
    const isBookmarked = this.bookmarks.some(b => 
      b.id === this.currentBook.id && b.page === this.currentPage
    );
    
    this.bookmarkBtn.innerHTML = isBookmarked ? 
      '<i class="bi bi-bookmark-fill"></i>' : 
      '<i class="bi bi-bookmark"></i>';
  }

  addToHistory(bookId, title) {
    // Remove if already exists
    this.readingHistory = this.readingHistory.filter(h => h.id !== bookId);
    
    // Add to beginning
    this.readingHistory.unshift({
      id: bookId,
      title: title,
      lastRead: Date.now()
    });
    
    // Keep only last 50 items
    this.readingHistory = this.readingHistory.slice(0, 50);
    
    localStorage.setItem('readingHistory', JSON.stringify(this.readingHistory));
  }

  saveProgress() {
    if (!this.currentBook) return;
    
    this.readingProgress[this.currentBook.id] = {
      page: this.currentPage,
      totalPages: this.totalPages,
      percentage: Math.round((this.currentPage / this.totalPages) * 100),
      lastRead: Date.now()
    };
    
    localStorage.setItem('readingProgress', JSON.stringify(this.readingProgress));
  }

  loadProgress() {
    if (!this.currentBook) return;
    
    const progress = this.readingProgress[this.currentBook.id];
    if (progress && progress.page) {
      this.currentPage = Math.min(progress.page, this.totalPages);
      this.displayPage();
    }
  }

  showLoading(show) {
    if (this.loadingEl) {
      this.loadingEl.style.display = show ? 'flex' : 'none';
    }
    if (this.contentEl) {
      this.contentEl.style.display = show ? 'none' : 'block';
    }
  }

  showError(message) {
    this.showLoading(false);
    this.contentEl.innerHTML = `
      <div class="alert alert-danger m-4">
        <i class="bi bi-exclamation-triangle me-2"></i>
        ${message}
      </div>
    `;
    this.contentEl.style.display = 'block';
  }

  getCachedContent(bookId) {
    const cacheKey = `book_${bookId}`;
    if (this.contentCache.has(cacheKey)) {
      const cached = this.contentCache.get(cacheKey);
      // Check if cache is still valid (24 hours)
      if (Date.now() - cached.timestamp < 24 * 60 * 60 * 1000) {
        return cached.content;
      } else {
        this.contentCache.delete(cacheKey);
      }
    }
    
    // Try localStorage for persistent cache
    try {
      const stored = localStorage.getItem(`bookContent_${bookId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Date.now() - parsed.timestamp < 24 * 60 * 60 * 1000) {
          // Add to memory cache for faster access
          this.contentCache.set(cacheKey, parsed);
          return parsed.content;
        } else {
          localStorage.removeItem(`bookContent_${bookId}`);
        }
      }
    } catch (e) {
      console.warn('Failed to load from localStorage cache:', e);
    }
    
    return null;
  }

  cacheContent(bookId, content) {
    const cacheKey = `book_${bookId}`;
    const cacheData = {
      content: content,
      timestamp: Date.now()
    };
    
    // Store in memory cache
    this.contentCache.set(cacheKey, cacheData);
    
    // Store in localStorage for persistence
    try {
      localStorage.setItem(`bookContent_${bookId}`, JSON.stringify(cacheData));
    } catch (e) {
      console.warn('Failed to save to localStorage cache:', e);
      // If localStorage is full, try to clear old entries
      this.clearOldCache();
    }
  }

  clearOldCache() {
    try {
      const keys = Object.keys(localStorage);
      const bookCacheKeys = keys.filter(key => key.startsWith('bookContent_'));
      
      // Sort by timestamp and remove oldest entries
      const cacheEntries = bookCacheKeys.map(key => {
        try {
          const data = JSON.parse(localStorage.getItem(key));
          return { key, timestamp: data.timestamp };
        } catch (e) {
          return { key, timestamp: 0 };
        }
      }).sort((a, b) => a.timestamp - b.timestamp);
      
      // Remove oldest 50% of cached books
      const toRemove = Math.floor(cacheEntries.length / 2);
      for (let i = 0; i < toRemove; i++) {
        localStorage.removeItem(cacheEntries[i].key);
      }
    } catch (e) {
      console.warn('Failed to clear old cache:', e);
    }
  }

  close() {
    this.modal.style.display = 'none';
    this.backdrop.style.display = 'none';
    document.body.style.overflow = '';
    this.currentBook = null;
    this.currentContent = '';
    this.originalContent = '';
    this.isTranslated = false;
    
    // Clear translation cache to free memory
    this.translatedPages.clear();
    
    // Keep content cache but limit size
    if (this.contentCache.size > 5) {
      const entries = Array.from(this.contentCache.entries());
      entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
      this.contentCache.clear();
      // Keep only 3 most recent
      for (let i = 0; i < Math.min(3, entries.length); i++) {
        this.contentCache.set(entries[i][0], entries[i][1]);
      }
    }
  }
}

// Initialize reader when DOM is ready
function initReader() {
  console.log('Initializing BookReader...');
  try {
    window.bookReader = new BookReader();
    console.log('BookReader initialized successfully');
  } catch (error) {
    console.error('Failed to initialize BookReader:', error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initReader);
} else {
  initReader();
}
