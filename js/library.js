// Library Module - Advanced Search and Filtering
class Library {
  constructor() {
    this.currentResults = [];
    this.currentPage = 1;
    this.resultsPerPage = 12;
    this.totalResults = 0;
    this.currentQuery = '';
    this.filters = {
      language: '',
      topic: '',
      author: '',
      copyright: 'all'
    };
    this.sortBy = 'popular';
    this.favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    
    // Pastikan DOM sudah siap
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initializeElements();
        this.bindEvents();
        this.loadInitialBooks();
      });
    } else {
      this.initializeElements();
      this.bindEvents();
      this.loadInitialBooks();
    }
  }

  initializeElements() {
    this.searchInput = document.getElementById('searchInput');
    this.searchBtn = document.getElementById('searchBtn');
    this.clearBtn = document.getElementById('clearBtn');
    const el = document.getElementById('namaId');
    if (el) el.classList.add('active');
    
    this.resultsEl = document.getElementById('results');
    this.statusEl = document.getElementById('libraryStatus');
    this.paginationEl = document.getElementById('pagination');
    this.filtersEl = document.getElementById('filters');
    this.sortEl = document.getElementById('sortBy');
    this.languageFilter = document.getElementById('languageFilter');
    this.topicFilter = document.getElementById('topicFilter');
    this.copyrightFilter = document.getElementById('copyrightFilter');
  }

  bindEvents() {
    this.searchBtn?.addEventListener('click', () => this.search());
    this.clearBtn?.addEventListener('click', () => this.clearSearch());
    this.searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.search();
    });
    
    // Filter events
    this.languageFilter?.addEventListener('change', () => this.applyFilters());
    this.topicFilter?.addEventListener('change', () => this.applyFilters());
    this.copyrightFilter?.addEventListener('change', () => this.applyFilters());
    this.sortEl?.addEventListener('change', () => this.applySort());
    
    // Delegation for dynamic elements
    this.resultsEl?.addEventListener('click', (e) => this.handleResultClick(e));
    this.paginationEl?.addEventListener('click', (e) => this.handlePaginationClick(e));
  }

  async loadInitialBooks() {
    this.showStatus('loading', '<span class="spinner"></span> Memuat koleksi buku populer...');
    try {
      const response = await fetch('https://gutendex.com/books/?sort=popular');
      const data = await response.json();
      this.processResults(data);
    } catch (error) {
      this.showStatus('error', 'Gagal memuat koleksi. Silakan coba lagi.');
    }
  }

  showStatus(type, message) {
    if (this.statusEl) {
      this.statusEl.className = `status status-${type}`;
      this.statusEl.innerHTML = message;
    }
  }

  showFallbackBooks() {
    // Show some popular book IDs as fallback
    const fallbackBooks = [
      { id: 11, title: "Alice's Adventures in Wonderland", authors: [{ name: "Lewis Carroll" }], languages: ["en"] },
      { id: 74, title: "The Adventures of Tom Sawyer", authors: [{ name: "Mark Twain" }], languages: ["en"] },
      { id: 1342, title: "Pride and Prejudice", authors: [{ name: "Jane Austen" }], languages: ["en"] },
      { id: 84, title: "Frankenstein", authors: [{ name: "Mary Wollstonecraft Shelley" }], languages: ["en"] },
      { id: 1661, title: "The Adventures of Sherlock Holmes", authors: [{ name: "Arthur Conan Doyle" }], languages: ["en"] },
      { id: 2701, title: "Moby Dick", authors: [{ name: "Herman Melville" }], languages: ["en"] }
    ];
    
    this.currentResults = fallbackBooks;
    this.totalResults = fallbackBooks.length;
    this.renderResults();
    this.showStatus('Menampilkan buku-buku populer (mode offline)');
  }

  async search(query = null) {
    const searchQuery = query || this.searchInput?.value.trim() || '';
    if (!searchQuery && !this.hasActiveFilters()) {
      this.loadInitialBooks();
      return;
    }
    
    this.currentQuery = searchQuery;
    this.currentPage = 1;
    this.setStatus('loading', '<span class="spinner"></span> Mencari buku...');
    
    try {
      const url = this.buildSearchUrl(searchQuery);
      const response = await fetch(url);
      const data = await response.json();
      this.processResults(data);
    } catch (error) {
      this.setStatus('error', 'Pencarian gagal. Silakan coba lagi.');
    }
  }

  buildSearchUrl(query) {
    let url = 'https://gutendex.com/books/?';
    const params = new URLSearchParams();
    
    if (query) params.append('search', query);
    if (this.filters.language) params.append('languages', this.filters.language);
    if (this.filters.topic) params.append('topic', this.filters.topic);
    if (this.filters.author) params.append('author', this.filters.author);
    
    // Copyright filter
    if (this.filters.copyright === 'true') {
      params.append('copyright', 'true');
    } else if (this.filters.copyright === 'false') {
      params.append('copyright', 'false');
    }
    
    // Sorting
    if (this.sortBy === 'popular') {
      params.append('sort', 'popular');
    } else if (this.sortBy === 'ascending') {
      params.append('sort', 'ascending');
    } else if (this.sortBy === 'descending') {
      params.append('sort', 'descending');
    }
    
    // Pagination
    const offset = (this.currentPage - 1) * this.resultsPerPage;
    params.append('page', Math.floor(offset / 32) + 1); // Gutendex uses 32 items per page
    
    return url + params.toString();
  }

  processResults(data) {
    if (!data || !Array.isArray(data.results)) {
      this.showStatus('error', 'Format data tidak valid');
      return;
    }

    this.currentResults = data.results;
    this.totalResults = data.count || 0;
    
    if (this.currentResults.length === 0) {
      this.showStatus('info', 'Tidak ada buku ditemukan. Coba kata kunci lain.');
      if (this.resultsEl) this.resultsEl.innerHTML = '';
      if (this.paginationEl) this.paginationEl.innerHTML = '';
      return;
    }
    
    this.setStatus('success', `Ditemukan ${this.totalResults} buku`);
    this.renderResults();
    this.renderPagination();
    this.updateFilterOptions();
  }

  renderResults() {
    const html = this.currentResults.map(book => this.renderBookCard(book)).join('');
    this.resultsEl.innerHTML = html;
    
    // Animate cards
    requestAnimationFrame(() => {
      this.resultsEl.querySelectorAll('.book-card').forEach((card, i) => {
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, i * 50);
      });
    });
  }

  renderBookCard(book) {
    const cover = this.getCoverUrl(book.formats);
    const authors = this.getAuthorNames(book.authors);
    const subjects = (book.subjects || []).slice(0, 3).join(', ');
    const languages = (book.languages || []).join(', ').toUpperCase();
    const isFavorite = this.favorites.includes(book.id);
    const downloadFormat = this.getDownloadFormat(book.formats);
    
    return `
      <div class="col-12 col-sm-6 col-md-4 col-lg-3 d-flex">
        <div class="card book-card h-100 w-100" style="opacity: 0; transform: translateY(20px); transition: all 0.3s ease;">
          <div class="position-relative">
            <img class="card-img-top" src="${cover}" alt="${book.title}" loading="lazy">
            <span class="position-absolute top-0 end-0 m-2 badge bg-primary">${languages}</span>
            <button class="btn btn-sm position-absolute top-0 start-0 m-2 favorite-btn ${isFavorite ? 'active' : ''}" 
                    data-id="${book.id}" title="Tambah ke favorit">
              <i class="bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'}"></i>
            </button>
          </div>
          <div class="card-body d-flex flex-column">
            <h6 class="fw-bold mb-1 book-title" title="${book.title}">${book.title}</h6>
            <div class="text-muted small mb-1">${authors}</div>
            <div class="text-muted small mb-2" style="font-size: 0.75rem;">
              ${subjects ? `<i class="bi bi-tag me-1"></i>${subjects}` : ''}
            </div>
            <div class="small mb-2">
              <i class="bi bi-download me-1"></i>${book.download_count || 0} unduhan
            </div>
            <div class="mt-auto">
              <div class="btn-group w-100" role="group">
                <button class="btn btn-primary btn-sm btn-read" data-action="read" data-id="${book.id}" data-title="${book.title.replace(/"/g, '')}">
                  <i class="bi bi-book"></i> Baca
                </button>
                <button class="btn btn-outline-primary btn-sm" data-action="detail" data-id="${book.id}" data-title="${book.title.replace(/"/g, '')}">
                  <i class="bi bi-info-circle"></i>
                </button>
                ${downloadFormat ? `
                  <a class="btn btn-outline-success btn-sm" href="${downloadFormat.url}" 
                     data-action="download" data-mime="${downloadFormat.mime}" 
                     data-title="${book.title.replace(/"/g, '')}" title="Unduh">
                    <i class="bi bi-download"></i>
                  </a>
                ` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  renderPagination() {
    const totalPages = Math.ceil(this.totalResults / this.resultsPerPage);
    if (totalPages <= 1) {
      this.paginationEl.innerHTML = '';
      return;
    }
    
    let html = '<nav><ul class="pagination justify-content-center">';
    
    // Previous button
    html += `
      <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" data-page="${this.currentPage - 1}">
          <i class="bi bi-chevron-left"></i>
        </a>
      </li>
    `;
    
    // Page numbers
    const startPage = Math.max(1, this.currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    
    if (startPage > 1) {
      html += `<li class="page-item"><a class="page-link" href="#" data-page="1">1</a></li>`;
      if (startPage > 2) {
        html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
      }
    }
    
    for (let i = startPage; i <= endPage; i++) {
      html += `
        <li class="page-item ${i === this.currentPage ? 'active' : ''}">
          <a class="page-link" href="#" data-page="${i}">${i}</a>
        </li>
      `;
    }
    
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
      }
      html += `<li class="page-item"><a class="page-link" href="#" data-page="${totalPages}">${totalPages}</a></li>`;
    }
    
    // Next button
    html += `
      <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
        <a class="page-link" href="#" data-page="${this.currentPage + 1}">
          <i class="bi bi-chevron-right"></i>
        </a>
      </li>
    `;
    
    html += '</ul></nav>';
    this.paginationEl.innerHTML = html;
  }

  updateFilterOptions() {
    // Extract unique languages and topics from current results
    const languages = new Set();
    const topics = new Set();
    
    this.currentResults.forEach(book => {
      (book.languages || []).forEach(lang => languages.add(lang));
      (book.subjects || []).slice(0, 5).forEach(subject => {
        // Extract main topic from subject
        const mainTopic = subject.split('--')[0].trim();
        topics.add(mainTopic);
      });
    });
    
    // Update language filter if exists
    if (this.languageFilter && this.languageFilter.options.length <= 1) {
      languages.forEach(lang => {
        const option = document.createElement('option');
        option.value = lang;
        option.textContent = this.getLanguageName(lang);
        this.languageFilter.appendChild(option);
      });
    }
    
    // Update topic filter if exists
    if (this.topicFilter && this.topicFilter.options.length <= 1) {
      Array.from(topics).sort().slice(0, 20).forEach(topic => {
        const option = document.createElement('option');
        option.value = topic;
        option.textContent = topic;
        this.topicFilter.appendChild(option);
      });
    }
  }

  handleResultClick(e) {
    const target = e.target.closest('[data-action]');
    // Check for read button first
    const readBtn = e.target.closest('[data-action="read"]');
    if (readBtn) {
      const bookId = readBtn.dataset.id;
      const title = readBtn.dataset.title;
      console.log('Opening book:', bookId, title);
      if (window.bookReader) {
        window.bookReader.open(bookId, title);
      } else {
        console.error('BookReader not initialized');
      }
      return;
    }
    
    if (!target) {
      // Check for favorite button
      const favBtn = e.target.closest('.favorite-btn');
      if (favBtn) {
        this.toggleFavorite(favBtn.dataset.id);
        favBtn.classList.toggle('active');
        const icon = favBtn.querySelector('i');
        icon.classList.toggle('bi-heart');
        icon.classList.toggle('bi-heart-fill');
      }
      return;
    }
    
    const action = target.dataset.action;
    const id = target.dataset.id;
    const title = target.dataset.title;
    
    switch (action) {
      case 'read':
        if (window.bookReader) {
          window.bookReader.open(id, title);
        }
        break;
      case 'detail':
        this.showBookDetails(id, title);
        break;
      case 'download':
        this.downloadBook(target);
        break;
    }
  }

  handlePaginationClick(e) {
    e.preventDefault();
    const target = e.target.closest('[data-page]');
    if (!target) return;
    
    const page = parseInt(target.dataset.page);
    if (page && page !== this.currentPage) {
      this.currentPage = page;
      this.search(this.currentQuery);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async showBookDetails(bookId, title) {
    if (!window.info) return;
    
    window.info.open(title);
    window.info.set('<div class="text-center"><span class="spinner"></span> Memuat detail...</div>');
    
    try {
      const response = await fetch(`https://gutendex.com/books/${bookId}`);
      const book = await response.json();
      
      const cover = this.getCoverUrl(book.formats);
      const authors = this.getAuthorNames(book.authors);
      const subjects = (book.subjects || []).join(', ');
      const languages = (book.languages || []).map(l => this.getLanguageName(l)).join(', ');
      const downloadFormat = this.getDownloadFormat(book.formats);
      const bookshelves = (book.bookshelves || []).join(', ');
      
      const html = `
        <div class="row g-3">
          <div class="col-12 col-md-4 text-center">
            <img src="${cover}" alt="${book.title}" class="img-fluid rounded shadow-sm" style="max-height: 400px;">
            <div class="mt-3">
              <div class="d-grid gap-2">
                <button class="btn btn-primary" onclick="window.bookReader.open(${book.id}, '${title.replace(/'/g, '')}')">
                  <i class="bi bi-book me-2"></i>Baca Sekarang
                </button>
                ${downloadFormat ? `
                  <a class="btn btn-success" href="${downloadFormat.url}" download>
                    <i class="bi bi-download me-2"></i>Unduh ${downloadFormat.format}
                  </a>
                ` : ''}
                <a class="btn btn-outline-secondary" href="https://www.gutenberg.org/ebooks/${book.id}" target="_blank">
                  <i class="bi bi-box-arrow-up-right me-2"></i>Buka di Gutenberg
                </a>
              </div>
            </div>
          </div>
          <div class="col-12 col-md-8">
            <h4 class="mb-3">${book.title}</h4>
            <table class="table table-sm">
              <tr>
                <th width="30%">Penulis</th>
                <td>${authors || 'Tidak diketahui'}</td>
              </tr>
              <tr>
                <th>Bahasa</th>
                <td>${languages}</td>
              </tr>
              <tr>
                <th>Unduhan</th>
                <td>${book.download_count || 0}</td>
              </tr>
              ${bookshelves ? `
                <tr>
                  <th>Rak Buku</th>
                  <td>${bookshelves}</td>
                </tr>
              ` : ''}
              ${book.copyright !== undefined ? `
                <tr>
                  <th>Hak Cipta</th>
                  <td>${book.copyright ? 'Dilindungi' : 'Domain Publik'}</td>
                </tr>
              ` : ''}
            </table>
            ${subjects ? `
              <div class="mt-3">
                <h6>Subjek/Topik:</h6>
                <div class="d-flex flex-wrap gap-1">
                  ${subjects.split(',').map(s => `<span class="badge bg-secondary">${s.trim()}</span>`).join('')}
                </div>
              </div>
            ` : ''}
            <div class="mt-3">
              <h6>Format Tersedia:</h6>
              <div class="list-group list-group-flush">
                ${this.renderAvailableFormats(book.formats)}
              </div>
            </div>
          </div>
        </div>
      `;
      
      window.info.set(html);
    } catch (error) {
      window.info.set('<div class="alert alert-danger">Gagal memuat detail buku.</div>');
    }
  }

  renderAvailableFormats(formats) {
    const formatList = [];
    const formatNames = {
      'application/epub+zip': 'EPUB',
      'application/pdf': 'PDF',
      'text/plain': 'Plain Text',
      'text/html': 'HTML',
      'application/x-mobipocket-ebook': 'MOBI',
      'application/rdf+xml': 'RDF/XML',
      'image/jpeg': 'Cover Image'
    };
    
    for (const [mime, url] of Object.entries(formats)) {
      const name = formatNames[mime.split(';')[0]] || mime;
      if (!mime.includes('image')) {
        formatList.push(`
          <a href="${url}" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" target="_blank">
            <span><i class="bi bi-file-earmark me-2"></i>${name}</span>
            <i class="bi bi-download"></i>
          </a>
        `);
      }
    }
    
    return formatList.join('');
  }

  downloadBook(element) {
    const url = element.getAttribute('href');
    const mime = element.dataset.mime || 'application/octet-stream';
    const baseTitle = element.dataset.title || 'ebook';
    
    let ext = 'bin';
    if (mime.includes('epub')) ext = 'epub';
    else if (mime.includes('pdf')) ext = 'pdf';
    else if (mime.includes('html')) ext = 'html';
    else if (mime.includes('text')) ext = 'txt';
    else if (mime.includes('mobi')) ext = 'mobi';
    
    const filename = `${baseTitle}.${ext}`.replace(/[^a-z0-9._-]/gi, '_');
    
    // Try direct download with CORS
    fetch(url, { mode: 'cors' })
      .then(response => {
        if (!response.ok) throw new Error('Download failed');
        return response.blob();
      })
      .then(blob => {
        const a = document.createElement('a');
        const objectUrl = URL.createObjectURL(blob);
        a.href = objectUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
      })
      .catch(() => {
        // Fallback: open in new tab
        window.open(url, '_blank', 'noopener');
      });
  }

  toggleFavorite(bookId) {
    const id = parseInt(bookId);
    const index = this.favorites.indexOf(id);
    
    if (index === -1) {
      this.favorites.push(id);
    } else {
      this.favorites.splice(index, 1);
    }
    
    localStorage.setItem('favorites', JSON.stringify(this.favorites));
  }

  applyFilters() {
    this.filters.language = this.languageFilter?.value || '';
    this.filters.topic = this.topicFilter?.value || '';
    this.filters.copyright = this.copyrightFilter?.value || 'all';
    this.currentPage = 1;
    this.search(this.currentQuery);
  }

  applySort() {
    this.sortBy = this.sortEl?.value || 'popular';
    this.currentPage = 1;
    this.search(this.currentQuery);
  }

  hasActiveFilters() {
    return this.filters.language || this.filters.topic || this.filters.author || this.filters.copyright !== 'all';
  }

  clearSearch() {
    if (this.searchInput) this.searchInput.value = '';
    this.currentQuery = '';
    this.filters = {
      language: '',
      topic: '',
      author: '',
      copyright: 'all'
    };
    if (this.languageFilter) this.languageFilter.value = '';
    if (this.topicFilter) this.topicFilter.value = '';
    if (this.copyrightFilter) this.copyrightFilter.value = 'all';
    this.loadInitialBooks();
  }

  setStatus(type, html) {
    if (!this.statusEl) return;
    
    const classes = {
      loading: 'alert-info',
      success: 'alert-success',
      error: 'alert-danger',
      info: 'alert-warning'
    };
    
    this.statusEl.className = `alert ${classes[type] || 'alert-info'} mb-3`;
    this.statusEl.innerHTML = html;
    this.statusEl.style.display = 'block';
    
    if (type === 'success') {
      setTimeout(() => {
        this.statusEl.style.display = 'none';
      }, 3000);
    }
  }

  getCoverUrl(formats) {
    return formats?.['image/jpeg'] || 'https://via.placeholder.com/300x400/e9ecef/495057?text=No+Cover';
  }

  getAuthorNames(authors) {
    if (!authors || authors.length === 0) return 'Unknown Author';
    return authors.map(a => a.name).join(', ');
  }

  getDownloadFormat(formats) {
    const preferred = [
      'application/epub+zip',
      'application/pdf',
      'text/plain; charset=utf-8',
      'text/plain',
      'text/html'
    ];
    
    for (const pref of preferred) {
      for (const [mime, url] of Object.entries(formats || {})) {
        if (mime.toLowerCase().includes(pref.split(';')[0])) {
          let format = 'File';
          if (mime.includes('epub')) format = 'EPUB';
          else if (mime.includes('pdf')) format = 'PDF';
          else if (mime.includes('text')) format = 'TXT';
          else if (mime.includes('html')) format = 'HTML';
          
          return { mime, url, format };
        }
      }
    }
    return null;
  }

  getLanguageName(code) {
    const languages = {
      'en': 'English',
      'fr': 'Français',
      'de': 'Deutsch',
      'es': 'Español',
      'it': 'Italiano',
      'pt': 'Português',
      'nl': 'Nederlands',
      'ru': 'Русский',
      'zh': '中文',
      'ja': '日本語',
      'ar': 'العربية',
      'hi': 'हिन्दी',
      'id': 'Indonesia'
    };
    return languages[code] || code.toUpperCase();
  }
}

// Initialize library when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.library = new Library();
  });
} else {
  window.library = new Library();
}

// Tambahkan di constructor atau bindEvents
this.searchInput.addEventListener('input', (e) => {
  clearTimeout(this.suggestionTimeout);
  const query = e.target.value.trim();

  if (query.length < 2) {
    document.getElementById('searchSuggestions').classList.remove('show');
    return;
  }

  this.suggestionTimeout = setTimeout(() => {
    // Contoh: ambil suggestion dari hasil saat ini
    const suggestions = this.currentResults
      .map(book => book.title)
      .filter(title => title.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 5);

    const suggestionsEl = document.getElementById('searchSuggestions');
    if (suggestionsEl) {
      if (suggestions.length) {
        suggestionsEl.innerHTML = suggestions.map(s => `
          <div class="suggestion-item" onclick="window.library.search('${s.replace(/'/g, "\\'")}')">
            <i class="bi bi-search me-1"></i>${s}
          </div>
        `).join('');
        suggestionsEl.classList.add('show');
      } else {
        suggestionsEl.classList.remove('show');
      }
    }
  }, 200);
});

// Tutup suggestion saat klik di luar
document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-bar')) {
    const suggestionsEl = document.getElementById('searchSuggestions');
    if (suggestionsEl) suggestionsEl.classList.remove('show');
  }
});
