/* =============================================
   UPLOAD PAGE — upload.js
   ============================================= */

// ---- Theme & Music (Shared) ----
(function initShared() {
  const saved = localStorage.getItem('nf-theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);

  const themeBtn = document.getElementById('theme-btn');
  if (themeBtn) {
    themeBtn.textContent = saved === 'dark' ? '☀️' : '🌙';
    themeBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('nf-theme', next);
      themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
    });
  }

  const music = document.getElementById('bg-music');
  const musicBtn = document.getElementById('music-btn');
  let playing = false;

  if (music && musicBtn) {
    music.volume = 0.18;

    const updateMusicBtn = () => {
      if (playing) {
        musicBtn.innerHTML = '<span class="music-bars"><span class="music-bar"></span><span class="music-bar"></span><span class="music-bar"></span></span>';
        musicBtn.classList.add('music-playing');
      } else {
        musicBtn.textContent = '🎵';
        musicBtn.classList.remove('music-playing');
      }
    };

    musicBtn.addEventListener('click', async () => {
      try {
        if (playing) {
          music.pause();
          playing = false;
        } else {
          await music.play();
          playing = true;
        }
        updateMusicBtn();
        localStorage.setItem('nf-music', playing ? 'on' : 'off');
      } catch (e) {
        showToast('🎵 Music unavailable in this environment', 'info');
      }
    });
  }
})();

// ---- Toast ----
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3100);
}

// ---- Loader ----
function showLoader(text = 'Processing...') {
  const loader = document.getElementById('loader');
  const loaderText = document.getElementById('loader-text');
  if (loader) {
    loader.classList.remove('hidden');
    if (loaderText) loaderText.textContent = text;
  }
}

function hideLoader() {
  const loader = document.getElementById('loader');
  if (loader) loader.classList.add('hidden');
}

// ---- Progress Bar ----
function updateProgress(pct) {
  const bar = document.getElementById('progress-bar');
  if (bar) bar.style.width = pct + '%';
}

function showProgress() {
  const wrap = document.getElementById('progress-wrap');
  if (wrap) wrap.classList.add('show');
}

function hideProgress() {
  const wrap = document.getElementById('progress-wrap');
  if (wrap) wrap.classList.remove('show');
}

// ---- File Upload Logic ----
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileInfo = document.getElementById('file-info');
const fileName = document.getElementById('file-name');
const fileSize = document.getElementById('file-size');
const processBtn = document.getElementById('process-btn');

let selectedFile = null;

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function handleFile(file) {
  if (!file) return;
  if (file.type !== 'application/pdf') {
    showToast('Please upload a PDF file only', 'error');
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    showToast('File is too large (max 50MB)', 'error');
    return;
  }

  selectedFile = file;
  fileName.textContent = file.name;
  fileSize.textContent = formatSize(file.size);
  fileInfo.classList.add('show');
  processBtn.classList.add('show');
  showToast('✅ PDF selected: ' + file.name, 'success');
}

// Drag & Drop events
if (dropZone) {
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', (e) => {
    if (!dropZone.contains(e.relatedTarget)) {
      dropZone.classList.remove('drag-over');
    }
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    handleFile(file);
  });
}

if (fileInput) {
  fileInput.addEventListener('change', () => {
    handleFile(fileInput.files[0]);
  });
}

// ---- PDF Processing with PDF.js ----
if (processBtn) {
  processBtn.addEventListener('click', async () => {
    if (!selectedFile) {
      showToast('Please select a PDF first', 'error');
      return;
    }

    showLoader('Reading PDF pages...');
    showProgress();
    updateProgress(10);

    try {
      // Set PDF.js worker
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

      const arrayBuffer = await selectedFile.arrayBuffer();
      updateProgress(25);

      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      updateProgress(40);

      const totalPages = pdf.numPages;
      let fullText = '';
      let loaderText = document.getElementById('loader-text');

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        if (loaderText) {
          loaderText.textContent = `Extracting page ${pageNum} of ${totalPages}...`;
        }
        const page = await pdf.getPage(pageNum);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += pageText + '\n\n';

        const pct = 40 + Math.floor((pageNum / totalPages) * 40);
        updateProgress(pct);
      }

      if (loaderText) loaderText.textContent = 'Structuring notes...';
      updateProgress(85);

      // Structure the text
      const structuredNotes = structureText(fullText, selectedFile.name);

      // Save to localStorage
      localStorage.setItem('nf-notes', structuredNotes);
      localStorage.setItem('nf-source', selectedFile.name);
      localStorage.setItem('nf-date', new Date().toLocaleDateString());

      updateProgress(100);

      setTimeout(() => {
        hideLoader();
        hideProgress();
        window.location.href = 'notes.html';
      }, 600);

    } catch (error) {
      console.error('PDF error:', error);
      hideLoader();
      hideProgress();
      showToast('Failed to process PDF. Please try another file.', 'error');
    }
  });
}

// ---- Text Structuring ----
function structureText(rawText, sourceName) {
  const lines = rawText
    .split(/\n+/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  const title = sourceName.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ');

  let html = `<h1>${escapeHtml(capitalize(title))}</h1>\n`;

  let bulletBuffer = [];
  let prevWasHeading = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip very short lines
    if (line.length < 2) continue;

    // Detect heading candidates: short, ends without period, mixed casing or all caps
    const isHeading =
      line.length <= 80 &&
      !line.endsWith('.') &&
      !line.endsWith(',') &&
      (
        isAllCaps(line) ||
        isCapitalized(line) ||
        /^[A-Z]/.test(line) && line.split(' ').length <= 7
      ) &&
      line.split(' ').length <= 10;

    if (isHeading && line.length > 3) {
      // Flush bullet buffer
      if (bulletBuffer.length > 0) {
        html += '<ul>\n';
        bulletBuffer.forEach(b => {
          html += `  <li>${escapeHtml(b)}</li>\n`;
        });
        html += '</ul>\n';
        bulletBuffer = [];
      }

      if (isAllCaps(line) || line.split(' ').length <= 4) {
        html += `<h2>${escapeHtml(capitalize(line))}</h2>\n`;
      } else {
        html += `<h3>${escapeHtml(line)}</h3>\n`;
      }
      prevWasHeading = true;
    } else {
      // Regular text — break into bullet points by sentence
      const sentences = line
        .split(/(?<=[.!?])\s+/)
        .map(s => s.trim())
        .filter(s => s.length > 5);

      if (sentences.length > 1) {
        sentences.forEach(s => {
          if (s.length > 5) bulletBuffer.push(s);
        });
      } else if (line.length > 5) {
        bulletBuffer.push(line);
      }

      prevWasHeading = false;

      // Flush buffer every 5 bullets
      if (bulletBuffer.length >= 5) {
        html += '<ul>\n';
        bulletBuffer.forEach(b => {
          html += `  <li>${escapeHtml(b)}</li>\n`;
        });
        html += '</ul>\n';
        bulletBuffer = [];
      }
    }
  }

  // Flush any remaining bullets
  if (bulletBuffer.length > 0) {
    html += '<ul>\n';
    bulletBuffer.forEach(b => {
      html += `  <li>${escapeHtml(b)}</li>\n`;
    });
    html += '</ul>\n';
  }

  return html;
}

function isAllCaps(str) {
  return str === str.toUpperCase() && /[A-Z]/.test(str);
}

function isCapitalized(str) {
  return str.split(' ').filter(w => w.length > 3).every(w => /^[A-Z]/.test(w));
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
