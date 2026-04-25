/* =============================================
   EXPORT PAGE — export.js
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

// ---- Load Notes & Render Preview ----
const previewContent = document.getElementById('pdf-preview-content');
const savedNotes = localStorage.getItem('nf-notes');
const savedSource = localStorage.getItem('nf-source') || 'my-notes.pdf';
const savedDate = localStorage.getItem('nf-date') || new Date().toLocaleDateString();

function renderPreview() {
  if (!previewContent) return;

  const showDate = document.getElementById('opt-date')?.checked;
  const showBranding = document.getElementById('opt-branding')?.checked;
  const showHighlights = document.getElementById('opt-highlights')?.checked;
  const fontSize = document.getElementById('font-size')?.value || 'medium';

  const fontSizeMap = { small: '10px', medium: '12px', large: '14px' };
  previewContent.style.fontSize = fontSizeMap[fontSize] || '12px';

  if (!savedNotes) {
    previewContent.innerHTML = `
      <div class="preview-empty">
        <span class="empty-icon">📭</span>
        <h3>No notes yet</h3>
        <p>Upload a PDF and generate notes first, then come back to export.</p>
        <a href="index.html" style="
          display: inline-flex; align-items: center; gap: 0.5rem;
          margin-top: 1rem; padding: 0.6rem 1.4rem;
          background: linear-gradient(135deg, #6c63ff, #4e46e5);
          color: white; border-radius: 50px; text-decoration: none;
          font-weight: 600; font-size: 0.9rem;
          box-shadow: 0 4px 15px rgba(108,99,255,0.35);
        ">📄 Upload PDF</a>
      </div>
    `;
    return;
  }

  let headerHtml = '';

  if (showBranding) {
    headerHtml += `
      <div style="
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1.5rem;
        padding-bottom: 1rem;
        border-bottom: 2px solid rgba(108,99,255,0.15);
      ">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="
            width: 28px; height: 28px;
            background: linear-gradient(135deg, #6c63ff, #ff6b9d);
            border-radius: 7px;
            display: flex; align-items: center; justify-content: center;
            font-size: 14px; color: white;
          ">📝</div>
          <span style="font-family: 'Poppins', sans-serif; font-weight: 700; font-size: 13px; color: #6c63ff;">NoteFlow</span>
        </div>
        ${showDate ? `<span style="font-size: 10px; color: #718096;">${savedDate}</span>` : ''}
      </div>
    `;
  } else if (showDate) {
    headerHtml += `<p style="font-size: 10px; color: #718096; margin-bottom: 1rem; text-align: right;">${savedDate}</p>`;
  }

  let notesHtml = savedNotes;

  if (!showHighlights) {
    // Strip highlight marks
    notesHtml = notesHtml.replace(/<mark[^>]*>(.*?)<\/mark>/gi, '$1');
  }

  previewContent.innerHTML = headerHtml + notesHtml;
}

renderPreview();

// Re-render on option changes
['opt-date', 'opt-branding', 'opt-highlights', 'font-size'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', renderPreview);
});

// ---- Export as PDF ----
const btnExportPdf = document.getElementById('btn-export-pdf');
const exportProgress = document.getElementById('export-progress');
const exportFill = document.getElementById('export-fill');
const exportTitle = document.getElementById('export-title');

if (btnExportPdf) {
  btnExportPdf.addEventListener('click', async () => {
    if (!savedNotes) {
      showToast('No notes to export. Upload a PDF first!', 'warning');
      return;
    }

    const filename = (document.getElementById('filename-input')?.value || 'my-notes').trim() || 'my-notes';
    const pageSize = document.getElementById('page-size')?.value || 'a4';
    const showPageNumbers = document.getElementById('opt-page-numbers')?.checked;

    // Show progress overlay
    if (exportProgress) {
      exportProgress.classList.add('show');
      if (exportTitle) exportTitle.textContent = 'Capturing notes...';
      // Reset animation by re-inserting the fill
      if (exportFill) {
        exportFill.style.animation = 'none';
        void exportFill.offsetWidth;
        exportFill.style.animation = '';
      }
    }

    try {
      await sleep(300);

      if (exportTitle) exportTitle.textContent = 'Rendering PDF...';

      const { jsPDF } = window.jspdf;

      const pageSizeMap = {
        a4: [210, 297],
        letter: [216, 279],
        a5: [148, 210],
      };

      const [pgW, pgH] = pageSizeMap[pageSize] || [210, 297];

      // Capture the preview as canvas
      const canvas = await html2canvas(previewContent, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        allowTaint: true,
      });

      if (exportTitle) exportTitle.textContent = 'Building PDF pages...';
      await sleep(200);

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: pageSize,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const imgWidth = pgW - 20; // 10mm margin each side
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let yPosition = 10;
      let pageCount = 1;
      const pageContentHeight = pgH - 20; // 10mm margin each side

      // Handle multi-page by splitting the image
      while (yPosition < imgHeight) {
        if (pageCount > 1) {
          pdf.addPage();
        }

        const sourceY = (yPosition / imgHeight) * canvas.height;
        const sliceHeight = Math.min(
          (pageContentHeight / imgHeight) * canvas.height,
          canvas.height - sourceY
        );
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sliceHeight;
        const ctx = sliceCanvas.getContext('2d');
        ctx.drawImage(canvas, 0, sourceY, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

        const sliceData = sliceCanvas.toDataURL('image/jpeg', 0.92);
        const sliceImgHeight = (sliceHeight / canvas.height) * imgHeight;

        pdf.addImage(sliceData, 'JPEG', 10, 10, imgWidth, sliceImgHeight);

        if (showPageNumbers) {
          pdf.setFontSize(8);
          pdf.setTextColor(150, 150, 150);
          pdf.text(
            `Page ${pageCount}`,
            pgW / 2,
            pgH - 4,
            { align: 'center' }
          );
        }

        yPosition += pageContentHeight;
        pageCount++;
      }

      if (exportTitle) exportTitle.textContent = 'Saving file...';
      await sleep(300);

      pdf.save(filename + '.pdf');

      // Hide progress
      setTimeout(() => {
        if (exportProgress) exportProgress.classList.remove('show');
        showToast('PDF exported successfully! 🎉', 'success');
      }, 500);

    } catch (err) {
      console.error('Export error:', err);
      if (exportProgress) exportProgress.classList.remove('show');
      showToast('Export failed. Please try again.', 'error');
    }
  });
}

// ---- Download as Text ----
const btnDownloadTxt = document.getElementById('btn-download-txt');

if (btnDownloadTxt) {
  btnDownloadTxt.addEventListener('click', () => {
    if (!savedNotes) {
      showToast('No notes to download', 'warning');
      return;
    }

    // Extract plain text from HTML
    const temp = document.createElement('div');
    temp.innerHTML = savedNotes;
    const plainText = temp.innerText;

    const filename = (document.getElementById('filename-input')?.value || 'my-notes').trim() || 'my-notes';
    const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename + '.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Text file downloaded!', 'success');
  });
}

// ---- Download as HTML ----
const btnDownloadHtml = document.getElementById('btn-download-html');

if (btnDownloadHtml) {
  btnDownloadHtml.addEventListener('click', () => {
    if (!savedNotes) {
      showToast('No notes to download', 'warning');
      return;
    }

    const filename = (document.getElementById('filename-input')?.value || 'my-notes').trim() || 'my-notes';

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${filename} - NoteFlow</title>
  <style>
    body { font-family: 'Inter', sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; color: #1a1f36; line-height: 1.8; }
    h1 { color: #6c63ff; border-bottom: 2px solid rgba(108,99,255,0.2); padding-bottom: 10px; }
    h2 { color: #2d3748; }
    h3 { color: #4a5568; }
    ul, ol { padding-left: 1.5rem; }
    li { margin: 5px 0; }
    mark { background: rgba(255,214,0,0.4); border-radius: 3px; padding: 0 2px; }
    blockquote { border-left: 3px solid #6c63ff; padding: 8px 16px; margin: 12px 0; background: rgba(108,99,255,0.05); }
    .footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; color: #718096; font-size: 12px; text-align: center; }
  </style>
</head>
<body>
${savedNotes}
<div class="footer">Generated by NoteFlow · ${savedDate}</div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename + '.html';
    a.click();
    URL.revokeObjectURL(url);
    showToast('HTML file downloaded!', 'success');
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
