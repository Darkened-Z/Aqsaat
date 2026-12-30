// Turn one of the app's printable HTML pages (statements, reports) into a real
// PDF file, so it can be shared straight to WhatsApp from a phone or saved on a
// computer. The page is rendered in a hidden same-origin iframe and drawn to a
// canvas, which keeps Urdu text and receipt photos exactly as they look on screen.

const A4_W = 210, A4_H = 297, MARGIN = 8;

export async function htmlToPdfFile(html, fileName) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);

  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:820px;height:1200px;border:0;pointer-events:none';
  document.body.appendChild(frame);
  try {
    const doc = frame.contentDocument;
    doc.open();
    // Buttons, back bars and inline scripts belong to the on-screen page only.
    doc.write(html.replace(/<script[\s\S]*?<\/script>/gi, ''));
    doc.close();
    const hide = doc.createElement('style');
    // Phone browsers enlarge some text on wide pages by themselves; the PDF must keep the real sizes.
    hide.textContent = 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}.no-print,.action-bar,button{display:none!important}body{background:#fff}';
    doc.head.appendChild(hide);

    // Wait for fonts and every image (receipt photos) before drawing.
    // The font stylesheet must arrive first: until then fonts.ready resolves with nothing to wait for.
    await Promise.all(Array.from(doc.querySelectorAll('link[rel=stylesheet]')).map(l => new Promise(r => { l.onload = l.onerror = r; setTimeout(r, 6000); })));
    void doc.body.offsetHeight;
    if (doc.fonts && doc.fonts.ready) { try { await doc.fonts.ready; } catch (e) {} }
    await Promise.all(Array.from(doc.images).map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; setTimeout(r, 8000); })));

    // Attached pictures become their own pages at full quality, not part of the drawing.
    const pics = Array.from(doc.querySelectorAll('.pics img')).filter(i => i.naturalWidth).map(i => ({ src: i.src, w: i.naturalWidth, h: i.naturalHeight }));
    doc.querySelectorAll('.pics').forEach(n => n.remove());

    const body = doc.body;
    // Size the frame to the content so the PDF has no empty trailing page.
    frame.style.height = '10px';
    // Slips are one .page block: measure that, so stray page furniture (or a
    // page sent back from the View tab) can't add blank pages.
    const pageEl = doc.querySelector('.page');
    const contentH = pageEl ? Math.ceil(pageEl.getBoundingClientRect().bottom + 8)
      : Math.ceil(Math.max(body.scrollHeight, body.getBoundingClientRect().bottom + (parseFloat(frame.contentWindow.getComputedStyle(body).marginBottom) || 0)));
    frame.style.height = contentH + 'px';
    // Where a page may end without cutting through a row.
    const breaks = Array.from(doc.querySelectorAll('.plan,.sched tr,.sum,.sec,.sigs')).map(n => Math.floor(n.getBoundingClientRect().top * 2));
    const canvas = await html2canvas(doc.documentElement, { scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 820, width: 820, height: contentH, logging: false });
    return canvasToPdfFile(jsPDF, canvas, fileName, pics, breaks);
  } finally {
    frame.remove();
  }
}

// For a page already on screen (the agreement): draw that element as it is,
// at desktop width, leaving out .no-print controls.
export async function elementToPdfFile(el, fileName) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
  el.setAttribute('data-pdf-root', '1');
  try {
    const canvas = await html2canvas(el, {
      scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 820, logging: false,
      ignoreElements: n => n.classList && n.classList.contains('no-print'),
      onclone: d => { const c = d.querySelector('[data-pdf-root]'); if (c) { c.style.width = '780px'; c.style.border = '0'; } },
    });
    return canvasToPdfFile(jsPDF, canvas, fileName);
  } finally {
    el.removeAttribute('data-pdf-root');
  }
}

function canvasToPdfFile(jsPDF, canvas, fileName, pics = [], breaks = []) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const imgW = A4_W - MARGIN * 2;
  const pageH = A4_H - MARGIN * 2;
  const pxPerMm = canvas.width / imgW;
  const slicePx = Math.floor(pageH * pxPerMm);
  const finish = () => {
    pics.forEach(p => {
      const k = Math.min(imgW / p.w, pageH / p.h);
      pdf.addPage();
      pdf.addImage(p.src, 'JPEG', (A4_W - p.w * k) / 2, (A4_H - p.h * k) / 2, p.w * k, p.h * k);
    });
    return new File([pdf.output('blob')], fileName, { type: 'application/pdf' });
  };
  // A slip a little over one A4 page would otherwise be cut through its
  // signature row; shrink it onto one page instead.
  if (canvas.height > slicePx && canvas.height <= slicePx * 1.45) {
    const w = imgW * slicePx / canvas.height;
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', MARGIN + (imgW - w) / 2, MARGIN, w, pageH);
    return finish();
  }
  for (let y = 0, page = 0, h; y < canvas.height; y += h, page++) {
    h = Math.min(slicePx, canvas.height - y);
    if (y + h < canvas.height) h = Math.max(...breaks.filter(b => b > y + slicePx * 0.6 && b <= y + slicePx).map(b => b - y), 0) || h;
    const part = document.createElement('canvas');
    part.width = canvas.width; part.height = h;
    part.getContext('2d').drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
    if (page) pdf.addPage();
    pdf.addImage(part.toDataURL('image/jpeg', 0.92), 'JPEG', MARGIN, MARGIN, imgW, h / pxPerMm);
  }
  return finish();
}

// A phone photo, shrunk so a PDF with several stays small enough for WhatsApp.
export async function photoToJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function canShareFile(file) {
  try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { return false; }
}

export function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function safeFileName(s) {
  return (String(s || 'document').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'document').slice(0, 80) + '.pdf';
}
