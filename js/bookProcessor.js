class BookProcessor {
  static processContent(content) {
    // Remove Gutenberg header/footer
    content = content.replace(/^[\s\S]*?\*\*\* START OF.*?\n\n/m, '');
    content = content.replace(/\n\n\*\*\* END OF.*$/s, '');

    // Extract metadata
    const metadata = this.extractMetadata(content);
    content = metadata.content;

    // Process chapters
    const processedChapters = this.processChapters(content);
    
    return {
      metadata: metadata.info,
      chapters: processedChapters.chapters,
      content: this.formatContent(processedChapters.content)
    };
  }

  static extractMetadata(content) {
    const info = {
      title: '',
      author: '',
      translator: ''
    };

    // Extract title and author
    const titleMatch = content.match(/^([^\n]+)\s*(?:by|By)\s*([^\n]+)/);
    if (titleMatch) {
      info.title = titleMatch[1].trim();
      info.author = titleMatch[2].trim();
      content = content.replace(titleMatch[0], '').trim();
    }

    return { info, content };
  }

  static processChapters(content) {
    const chapters = [];
    const chapterPattern = /(?:CHAPTER|Chapter)\s+(?:[IVXLCDMivxlcdm0-9]+|[0-9]+)[\.:\s]+([^\n]+)/g;
    
    // Replace chapter headers with formatted HTML
    content = content.replace(chapterPattern, (match, title) => {
      chapters.push({
        title: match.trim(),
        name: title.trim()
      });

      return `
        <div class="chapter-header" id="chapter-${chapters.length}">
          <h2 class="chapter-title">${match.trim()}</h2>
          <div class="chapter-decoration">❧</div>
        </div>
      `;
    });

    return { chapters, content };
  }

  static formatContent(content) {
    // Create table of contents if we have multiple chapters
    const tocMatch = content.match(/(?:CONTENTS|Table of Contents)[\s\S]+?(?=CHAPTER|$)/i);
    let toc = '';
    
    if (tocMatch) {
      toc = `
        <div class="toc-container">
          <h2 class="toc-header">Table of Contents</h2>
          <div class="toc-content">
            ${tocMatch[0].trim()
              .split('\n')
              .filter(line => line.trim())
              .map(line => `<div class="toc-item">${line.trim()}</div>`)
              .join('')}
          </div>
        </div>
      `;
      content = content.replace(tocMatch[0], '');
    }

    // Format paragraphs
    content = content
      .split('\n\n')
      .map(para => {
        para = para.trim();
        if (!para) return '';
        if (para.startsWith('<')) return para; // Skip already formatted HTML
        return `<p>${para}</p>`;
      })
      .join('\n\n');

    // Add table of contents at the top
    return toc + content;
  }
}

// Add to window object to make it globally available
window.BookProcessor = BookProcessor;
