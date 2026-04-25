/* =============================================
   NOTES PAGE — notes.js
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
  const lt = document.getElementById('loader-text');
  if (loader) {
    loader.classList.remove('hidden');
    if (lt) lt.textContent = text;
  }
}

function hideLoader() {
  const loader = document.getElementById('loader');
  if (loader) loader.classList.add('hidden');
}

// ---- Editor Setup ----
const editor = document.getElementById('notes-editor');
const saveStatusText = document.getElementById('save-status-text');
const saveDot = document.getElementById('save-dot');

// Load saved notes
function loadNotes() {
  const saved = localStorage.getItem('nf-notes');
  if (saved && editor) {
    editor.innerHTML = saved;
    updateStats();
    updateToc();
  } else if (editor) {
    editor.innerHTML = '';
  }
}

loadNotes();

// Auto-save with debounce
let saveTimer = null;

function markUnsaved() {
  if (saveStatusText) saveStatusText.textContent = 'Unsaved...';
  if (saveDot) saveDot.style.background = 'var(--warning)';
}

function markSaved() {
  if (saveStatusText) saveStatusText.textContent = 'Auto-saved';
  if (saveDot) saveDot.style.background = 'var(--success)';
}

if (editor) {
  editor.addEventListener('input', () => {
    markUnsaved();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      localStorage.setItem('nf-notes', editor.innerHTML);
      markSaved();
      updateStats();
      updateToc();
    }, 800);
  });
}

// ---- Stats ----
function updateStats() {
  if (!editor) return;

  const text = editor.innerText || '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const headings = editor.querySelectorAll('h1, h2, h3').length;
  const readTime = Math.max(1, Math.ceil(words / 200));

  const wordEl = document.getElementById('word-count');
  const charEl = document.getElementById('char-count');
  const headEl = document.getElementById('heading-count');
  const readEl = document.getElementById('read-time');

  if (wordEl) wordEl.textContent = words.toLocaleString();
  if (charEl) charEl.textContent = chars.toLocaleString();
  if (headEl) headEl.textContent = headings;
  if (readEl) readEl.textContent = readTime + ' min';
}

// ---- Table of Contents ----
function updateToc() {
  const tocList = document.getElementById('toc-list');
  if (!tocList || !editor) return;

  const headings = editor.querySelectorAll('h1, h2, h3');

  if (headings.length === 0) {
    tocList.innerHTML = '<li class="toc-item" style="color: var(--text3); font-style: italic;">No headings yet</li>';
    return;
  }

  tocList.innerHTML = '';
  headings.forEach((h, i) => {
    const indent = h.tagName === 'H1' ? 0 : h.tagName === 'H2' ? 8 : 16;
    const item = document.createElement('li');
    item.className = 'toc-item';
    item.style.paddingLeft = indent + 'px';
    item.textContent = h.textContent || `Heading ${i + 1}`;
    item.title = h.textContent;
    item.addEventListener('click', () => {
      h.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    tocList.appendChild(item);
  });
}

// ---- Highlight ----
const btnHighlight = document.getElementById('btn-highlight');
const btnRemoveHighlight = document.getElementById('btn-remove-highlight');

if (btnHighlight) {
  btnHighlight.addEventListener('click', () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      showToast('Select some text to highlight first', 'warning');
      return;
    }

    const range = selection.getRangeAt(0);

    // Check if selection is inside the editor
    if (!editor.contains(range.commonAncestorContainer)) {
      showToast('Select text inside the notes editor', 'warning');
      return;
    }

    const mark = document.createElement('mark');
    mark.className = 'highlight-yellow';
    try {
      range.surroundContents(mark);
      selection.removeAllRanges();
      localStorage.setItem('nf-notes', editor.innerHTML);
      showToast('Text highlighted!', 'success');
    } catch (e) {
      showToast('Cannot highlight across multiple paragraphs', 'warning');
    }
  });
}

if (btnRemoveHighlight) {
  btnRemoveHighlight.addEventListener('click', () => {
    const marks = editor.querySelectorAll('mark.highlight-yellow');
    if (marks.length === 0) {
      showToast('No highlights to remove', 'info');
      return;
    }
    marks.forEach(mark => {
      const parent = mark.parentNode;
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
      parent.removeChild(mark);
    });
    localStorage.setItem('nf-notes', editor.innerHTML);
    showToast(`Removed ${marks.length} highlight(s)`, 'success');
  });
}

// ---- Simplify Notes ----
const btnSimplify = document.getElementById('btn-simplify');

if (btnSimplify) {
  btnSimplify.addEventListener('click', async () => {
    if (!editor || !editor.innerText.trim()) {
      showToast('No notes to simplify', 'warning');
      return;
    }

    showLoader('Simplifying your notes...');

    await sleep(800);

    const text = editor.innerText;
    const simplified = simplifyText(text);

    editor.innerHTML = simplified;
    localStorage.setItem('nf-notes', editor.innerHTML);
    updateStats();
    updateToc();
    hideLoader();
    showToast('✨ Notes simplified!', 'success');
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Basic JS summarization: extract key sentences, remove filler, group into headings + bullets
function simplifyText(text) {
  const paragraphs = text.split(/\n{2,}/).filter(p => p.trim().length > 10);

  // Filler words/phrases to reduce
  const fillerPhrases = [
    /\b(therefore|furthermore|however|moreover|additionally|consequently|nevertheless|subsequently|notwithstanding|aforementioned)\b/gi,
    /\b(it is important to note that|it should be noted that|it is worth mentioning that|in other words|for the most part)\b/gi,
    /\b(very|quite|rather|somewhat|fairly|pretty|basically|literally|generally|typically)\b/gi,
  ];

  let html = '<h1>✨ Simplified Notes</h1>\n';

  // Group paragraphs into sections
  const chunkSize = Math.max(3, Math.ceil(paragraphs.length / 4));

  for (let i = 0; i < paragraphs.length; i += chunkSize) {
    const chunk = paragraphs.slice(i, i + chunkSize);
    const sectionNum = Math.floor(i / chunkSize) + 1;
    html += `<h2>Section ${sectionNum}</h2>\n<ul>\n`;

    chunk.forEach(para => {
      // Split into sentences
      const sentences = para
        .split(/(?<=[.!?])\s+/)
        .map(s => s.trim())
        .filter(s => s.length > 20);

      // Keep the most informative sentences (skip short/filler ones)
      const scored = sentences.map(s => ({
        text: s,
        score: scoreSentence(s)
      }));

      scored.sort((a, b) => b.score - a.score);

      const keep = scored.slice(0, Math.min(3, Math.ceil(sentences.length * 0.6)));
      keep.sort((a, b) => sentences.indexOf(a.text) - sentences.indexOf(b.text));

      keep.forEach(item => {
        let simplified = item.text;
        fillerPhrases.forEach(re => { simplified = simplified.replace(re, ''); });
        simplified = simplified.replace(/\s{2,}/g, ' ').trim();
        if (simplified.length > 15) {
          html += `  <li>${escapeHtml(simplified)}</li>\n`;
        }
      });
    });

    html += '</ul>\n';
  }

  return html;
}

function scoreSentence(sentence) {
  let score = 0;
  // Prefer sentences with numbers/data
  if (/\d/.test(sentence)) score += 3;
  // Prefer sentences with key indicator words
  if (/\b(key|important|main|primary|significant|essential|critical|fundamental|conclusion|result|finding|recommend)\b/i.test(sentence)) score += 4;
  // Prefer medium-length sentences (not too short, not too long)
  const words = sentence.split(/\s+/).length;
  if (words >= 8 && words <= 25) score += 2;
  if (words < 5) score -= 3;
  if (words > 40) score -= 2;
  // Penalize sentences starting with filler
  if (/^(it is|there are|there is|this is|as a)/i.test(sentence)) score -= 1;
  return score;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---- Text-to-Speech ----
const btnTts = document.getElementById('btn-tts');
const btnStopTts = document.getElementById('btn-stop-tts');
let currentUtterance = null;
let isSpeaking = false;

if (btnTts) {
  btnTts.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) {
      showToast('Text-to-speech is not supported in your browser', 'error');
      return;
    }

    if (!editor || !editor.innerText.trim()) {
      showToast('No notes to read aloud', 'warning');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      isSpeaking = false;
      btnTts.classList.remove('speaking');
      btnTts.textContent = '🔊 Read Aloud';
      btnStopTts.style.display = 'none';
      return;
    }

    const text = editor.innerText;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    utterance.volume = 0.95;

    // Prefer a natural-sounding voice
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v =>
      v.name.includes('Google') || v.name.includes('Natural') || v.lang === 'en-US'
    );
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => {
      isSpeaking = true;
      btnTts.classList.add('speaking');
      btnTts.innerHTML = '🔊 Reading...';
      if (btnStopTts) btnStopTts.style.display = 'flex';
    };

    utterance.onend = () => {
      isSpeaking = false;
      btnTts.classList.remove('speaking');
      btnTts.textContent = '🔊 Read Aloud';
      if (btnStopTts) btnStopTts.style.display = 'none';
      showToast('Finished reading your notes', 'success');
    };

    utterance.onerror = () => {
      isSpeaking = false;
      btnTts.classList.remove('speaking');
      btnTts.textContent = '🔊 Read Aloud';
      if (btnStopTts) btnStopTts.style.display = 'none';
    };

    currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
    showToast('Started reading notes aloud', 'info');
  });
}

if (btnStopTts) {
  btnStopTts.addEventListener('click', () => {
    window.speechSynthesis.cancel();
    isSpeaking = false;
    btnTts.classList.remove('speaking');
    btnTts.textContent = '🔊 Read Aloud';
    btnStopTts.style.display = 'none';
    showToast('Stopped reading', 'info');
  });
}

// ---- Download Notes ----
const btnDownload = document.getElementById('btn-download');

if (btnDownload) {
  btnDownload.addEventListener('click', () => {
    if (!editor || !editor.innerText.trim()) {
      showToast('No notes to download', 'warning');
      return;
    }

    const content = editor.innerText;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (localStorage.getItem('nf-source') || 'my-notes').replace(/\.pdf$/i, '') + '.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Notes downloaded as text file!', 'success');
  });
}

// ---- Sidebar Quick Actions ----
const btnClear = document.getElementById('btn-clear');
const btnCopy = document.getElementById('btn-copy');
const btnAddTitle = document.getElementById('btn-add-title');
const btnAddBullet = document.getElementById('btn-add-bullet');

if (btnClear) {
  btnClear.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all notes?')) {
      editor.innerHTML = '';
      localStorage.removeItem('nf-notes');
      updateStats();
      updateToc();
      markSaved();
      showToast('Notes cleared', 'info');
    }
  });
}

if (btnCopy) {
  btnCopy.addEventListener('click', async () => {
    if (!editor || !editor.innerText.trim()) {
      showToast('No notes to copy', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(editor.innerText);
      showToast('Notes copied to clipboard!', 'success');
    } catch (e) {
      showToast('Could not access clipboard', 'error');
    }
  });
}

if (btnAddTitle) {
  btnAddTitle.addEventListener('click', () => {
    if (!editor) return;
    editor.focus();
    const h1 = document.createElement('h1');
    h1.textContent = 'New Section';
    editor.appendChild(h1);

    // Place cursor at end of h1
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(h1);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);

    localStorage.setItem('nf-notes', editor.innerHTML);
    updateStats();
    updateToc();
    h1.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Added a new title heading', 'success');
  });
}

if (btnAddBullet) {
  btnAddBullet.addEventListener('click', () => {
    if (!editor) return;
    editor.focus();
    const ul = document.createElement('ul');
    const li = document.createElement('li');
    li.textContent = 'New bullet point';
    ul.appendChild(li);
    editor.appendChild(ul);

    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(li);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);

    localStorage.setItem('nf-notes', editor.innerHTML);
    updateStats();
    updateToc();
    ul.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Added a new bullet list', 'success');
  });
}

// Initial stats update
updateStats();
updateToc();
