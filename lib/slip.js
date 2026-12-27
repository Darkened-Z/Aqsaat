// Digital copies of the shop's paper slips: the installment slip (one per plan),
// an Udhar Book entry slip, and a payment receipt. Each builder takes plain data
// and returns a full HTML page sized for A4 at 820px wide, which openPdfSheet
// turns into a PDF to send or print. Everything shown comes from user data, so
// every value goes through esc().
import { LOCK_CLAUSE } from './agreement';

const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-PK');
const fmtDate = (ymd) => {
  if (!ymd) return '';
  const d = new Date(String(ymd).slice(0, 10) + 'T00:00:00');
  return isNaN(d) ? String(ymd) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// 13-digit CNIC as 12345-1234567-1, 11-digit mobile as 0300-1234567; anything else as typed.
export const fmtCnic = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 13 ? d.slice(0, 5) + '-' + d.slice(5, 12) + '-' + d.slice(12) : String(v || ''); };
export const fmtPhone = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 && d[0] === '0' ? d.slice(0, 4) + '-' + d.slice(4) : String(v || ''); };

// The shop's stamps (one per manager), drawn from Settings → Slip header and
// hidden until a Stamp button turns one on. Only one shows at a time.
function stampHtml(shop) {
  return (shop && Array.isArray(shop.stamps) ? shop.stamps : []).map((st, k) => {
    const lines = (st.lines || []).map(x => String(x || '').trim()).filter(Boolean);
    if (!lines.length) return '';
    const t = new Date(), today = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
    const dated = [...lines.slice(0, 2), '\u0000' + fmtDate(today), ...lines.slice(2)];
    return '<div class="stamp off" data-stamp="' + k + '" data-label="' + esc(st.label || 'Stamp ' + (k + 1)) + '">'
      + dated.map((l, i) => l[0] === '\u0000' ? '<div class="sd">Date: ' + esc(l.slice(1)) + '</div>' : '<div class="' + (i === 0 ? 's1' : i === 1 ? 's2' : 's3') + '">' + esc(l) + '</div>').join('') + '</div>';
  }).join('');
}
export const stampLabels = (html) => [...String(html).matchAll(/class="stamp(?: off)?" data-stamp="(\d+)" data-label="([^"]*)"/g)].map(m => ({ k: +m[1], label: m[2].replace(/&amp;/g, '&') }));
export const setStamp = (html, k) => html.replace(/class="stamp(?: off)?" data-stamp="(\d+)"/g, (m, i) => 'class="stamp' + (k != null && +i === +k ? '' : ' off') + '" data-stamp="' + i + '"');
export const COPY_LABELS = ['Customer copy', 'Shop copy'];
export const copyLabelOf = (html) => { const m = String(html).match(/<span class="copy">(Customer copy|Party copy|Shop copy)<\/span>/); return m ? m[1] : null; };
export const setCopyLabel = (html, label) => html.replace(/<span class="copy">(Customer copy|Party copy|Shop copy)<\/span>/, '<span class="copy">' + esc(label) + '</span>');

export const SLIP_TERMS = [
  { en: 'Each installment must be paid on or before its due date.', ur: 'ہر قسط مقررہ تاریخ تک ادا کرنا لازم ہے۔' },
  { en: 'Ownership remains with the company until payment is complete.', ur: 'مکمل ادائیگی تک چیز کی ملکیت ادارہ ہذا کے پاس رہے گی۔' },
  { en: 'In case of non-payment, the guarantor is liable for the balance.', ur: 'عدم ادائیگی کی صورت میں ضامن بقایا رقم کا ذمہ دار ہوگا۔' },
];

export const DEFAULT_TAGLINE = 'Mobiles · Vehicles · Electronics on Installments';

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:#fff;color:#1a2b1f;font-family:'Plus Jakarta Sans',Arial,sans-serif;font-size:13px}
.page{width:820px;margin:0 auto;padding:28px 32px 22px}
.ur{font-family:'Noto Nastaliq Urdu',serif;direction:rtl;line-height:1.9}
.mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums}
.hdr{display:flex;align-items:center;gap:16px}
.logo{width:60px;height:60px;border-radius:14px;background:#0f6b4b;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.logo img{width:40px;height:40px}
.biz{font-size:30px;font-weight:800;letter-spacing:.05em;color:#0f6b4b;text-transform:uppercase;line-height:1.05}
.tag{font-size:10.5px;font-weight:700;letter-spacing:.18em;color:#5f6b5a;text-transform:uppercase;margin-top:5px}
.addr{font-size:11.5px;color:#5f6b5a;margin-top:2px}
.contacts{display:flex;margin-top:12px;background:#0f6b4b;color:#fff;border-radius:9px;overflow:hidden}
.contact{flex:1;padding:7px 14px;border-left:1px solid rgba(255,255,255,.22)}
.contact:first-child{border-left:0}
.contact .role{font-size:9px;letter-spacing:.16em;text-transform:uppercase;opacity:.75;font-weight:700}
.contact .n{font-size:13.5px;font-weight:800;margin-top:1px}
.contact .p{font-size:11.5px;opacity:.92}
.titlebar{display:flex;align-items:stretch;gap:10px;margin:16px 0 4px}
.doc{flex:1;display:flex;align-items:center;gap:12px;border:1px solid #cfd8cf;border-radius:9px;padding:6px 14px}
.doc .en{font-size:14px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.doc .ur{font-size:15px;color:#3a4a3f}
.badge{margin-left:auto;font-size:10px;font-weight:800;letter-spacing:.12em;padding:4px 10px;border-radius:20px;text-transform:uppercase}
.b-active{background:#fdf2d9;color:#a26a10}.b-done{background:#eaf5ee;color:#0f6b4b}.b-late{background:#fdecea;color:#a4362b}
.box{border:1px solid #cfd8cf;border-radius:9px;padding:6px 12px;min-width:150px}
.lbl{font-size:9.5px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:#5f6b5a}
.val{font-size:14.5px;font-weight:700;margin-top:2px;min-height:19px}
.sec{margin-top:14px}
.sec-h{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.15em;text-transform:uppercase;margin-bottom:4px}
.sec-h i{width:4px;height:14px;background:#0f6b4b;border-radius:2px;display:inline-block}
.grid{display:grid;gap:4px 22px}
.g2{grid-template-columns:1fr 1fr}.g3{grid-template-columns:1fr 1fr 1fr}
.f .line{border-bottom:1px solid #b9c4b9;padding:3px 0 4px;font-size:14.5px;font-weight:600;min-height:27px;display:flex;justify-content:space-between;gap:10px;align-items:flex-end}
.f .line .ur{font-size:14px;font-weight:400;color:#3a4a3f}
.ticks{display:flex;gap:22px;align-items:center;border:1px solid #cfd8cf;border-radius:9px;padding:8px 14px;margin-top:12px}
.tick{display:inline-flex;align-items:center;gap:7px;font-size:11px;font-weight:800;letter-spacing:.12em}
.cb{width:15px;height:15px;border:1.5px solid #1a2b1f;border-radius:3px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;line-height:1;font-weight:800}
.cb.on{background:#0f6b4b;border-color:#0f6b4b;color:#fff}
.tbl{width:100%;border-collapse:separate;border-spacing:0;border:1px solid #cfd8cf;border-radius:9px;overflow:hidden;margin-top:12px}
.tbl th{background:#0f6b4b;color:#fff;font-size:10px;letter-spacing:.13em;text-transform:uppercase;text-align:left;padding:7px 12px}
.tbl td{padding:10px 12px;font-size:14.5px;border-top:1px solid #e3e8e3;font-weight:600}
.r{text-align:right}
.ids{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.ids.one{grid-template-columns:1fr}
.hdr .photo-p{width:64px;height:64px;border-radius:12px;object-fit:cover;flex-shrink:0;border:2px solid #0f6b4b}
.idbox{border:1px solid #cfd8cf;border-radius:9px;padding:6px 12px}
.idbox.pink{background:#fbeeec;border-color:#efcfca}.idbox.pink .lbl{color:#a4362b}
.plan{border:1px solid #cfd8cf;border-radius:10px;overflow:hidden;margin-top:14px}
.plan-h{background:#0f6b4b;color:#fff;padding:7px 14px;font-size:11px;font-weight:800;letter-spacing:.15em;text-transform:uppercase;display:flex;justify-content:space-between;align-items:center}
.plan-g{display:grid;grid-template-columns:1fr 1fr 1fr}
.cell{padding:8px 14px;border-top:1px solid #e3e8e3;border-left:1px solid #e3e8e3}
.cell:nth-child(3n+1){border-left:0}
.plan-g .cell:nth-child(-n+3){border-top:0}
.cell.pink{background:#fbeeec}.cell.pink .lbl{color:#a4362b}
.cell .val{font-size:15.5px}
.sched{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;padding:6px 14px 10px;border-top:1px solid #e3e8e3}
.sched table{width:100%;border-collapse:collapse;font-size:12px}
.sched th{font-size:9px;text-transform:uppercase;letter-spacing:.12em;color:#5f6b5a;text-align:left;padding:5px 6px;border-bottom:1.5px solid #cfd8cf}
.sched td{padding:4px 6px;border-bottom:1px solid #eef1ee}
.sum{display:flex;justify-content:space-between;padding:8px 14px;background:#f5f8f5;border-top:1px solid #e3e8e3;font-size:12.5px;font-weight:700}
.paid{color:#0f6b4b;font-weight:700}.late{color:#a4362b;font-weight:700}.mut{color:#7a7663}
.terms{display:grid;grid-template-columns:1fr 1fr;gap:18px;background:#eef4ef;border-left:4px solid #0f6b4b;border-radius:9px;padding:10px 16px;margin-top:14px;font-size:11.5px}
.terms b{font-size:11px;letter-spacing:.14em}
.terms ol{margin:4px 0 0;padding-left:18px}.terms li{margin:2px 0}
.terms .ur{font-size:12px;line-height:2}.terms .ur ol{padding-left:0;padding-right:18px}
.big{display:flex;align-items:center;justify-content:space-between;gap:16px;border-radius:12px;padding:14px 18px;margin-top:14px}
.big .amt{font-size:34px;font-weight:800;letter-spacing:-.01em}
.big .what{font-size:13px;font-weight:700}
.big .ur{font-size:15px}
.big.give{background:#fbeeec;border:1px solid #efcfca;color:#a4362b}
.big.got{background:#eaf5ee;border:1px solid #bfe0cc;color:#0f6b4b}
.photo{margin-top:12px;border:1px solid #cfd8cf;border-radius:9px;padding:8px;display:inline-block}
.photo img{max-width:260px;max-height:200px;display:block;border-radius:6px}
.sigs{display:grid;gap:30px;margin-top:46px}
.sig{position:relative;border-top:1.5px solid #1a2b1f;padding-top:6px;text-align:center;font-size:11px;font-weight:800;letter-spacing:.15em;text-transform:uppercase}
.sig .sigimg{position:absolute;left:0;right:0;bottom:calc(100% + 2px);margin:0 auto;height:54px;max-width:100%;object-fit:contain}
.u{font-family:'Noto Nastaliq Urdu',serif;letter-spacing:0;text-transform:none;font-weight:400;direction:rtl;unicode-bidi:isolate}
.terms b.u{letter-spacing:0;font-size:13px}
.sigs{position:relative}
.sigs:has(.stamp:not(.off)){margin-top:126px}
.stamp{position:absolute;left:2%;bottom:46px;transform:rotate(-4deg);border:2.5px solid #2b45b8;outline:1px solid #2b45b8;outline-offset:3px;border-radius:4px;padding:6px 14px 7px;color:#2b45b8;text-align:center;opacity:.88;font-family:Arial,sans-serif;line-height:1.25;pointer-events:none;z-index:2;background:transparent}
.stamp.off{display:none}
.stamp .s1{font-size:17px;font-weight:900;letter-spacing:.06em;text-transform:uppercase}
.stamp .s2{font-size:11.5px;font-weight:700;margin-top:1px}
.stamp .s3{font-size:10.5px;font-weight:700}
.stamp .sd{font-size:12px;font-weight:900;letter-spacing:.04em;color:#c62828;border-top:1px solid #2b45b8;border-bottom:1px solid #2b45b8;margin:3px -4px;padding:1px 0}
.sig .ur{font-size:12px;font-weight:400;letter-spacing:0;text-transform:none;display:block}
.foot{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:20px;padding-top:10px;border-top:1px solid #e3e8e3;font-size:11px;color:#5f6b5a}
.copy{background:#0f6b4b;color:#fff;font-weight:800;letter-spacing:.15em;font-size:11px;padding:6px 14px;border-radius:6px;text-transform:uppercase;white-space:nowrap}
.bar{position:sticky;bottom:0;display:flex;justify-content:flex-end;gap:8px;padding:12px 32px;background:#fff;border-top:1px solid #e3e8e3}
.bar button{padding:10px 18px;border-radius:8px;background:#0f6b4b;color:#fff;font-weight:700;border:0;cursor:pointer;font-family:inherit}
@page{size:A4;margin:8mm}
@media print{.no-print{display:none!important}.page{padding:6px 10px}}
`;

// Every slip's signature line carries a <!--sig:N:Label--> marker, so the app
// can offer "Sign" for each place and drop the drawn signature above the line.
export function signPlaces(html) {
  return [...String(html).matchAll(/<!--sig:(\d+):(.*?)-->/g)].map(m => ({ i: +m[1], label: m[2].replace(/&amp;/g, '&') }));
}
export function applySignatures(html, sigs) {
  if (!sigs) return html;
  return html.replace(/<!--sig:(\d+):(.*?)-->/g, (m, i) => sigs[i] ? '<img class="sigimg" alt="" src="' + sigs[i] + '">' : m);
}

// Pictures sent along with a slip: one page each after it, in print and in the PDF.
const PICS_CSS = '.pics{max-width:820px;margin:0 auto}.pic{position:relative;padding:16px 32px;text-align:center;break-before:page;break-inside:avoid}.pic img{max-width:100%;max-height:270mm}@media print{.pic{padding:0}}';
export function addPictures(html, pics) {
  if (!pics || !pics.length) return html;
  const block = '<div class="pics"><style>' + PICS_CSS + '</style>' + pics.map(p => '<div class="pic"><img alt="" src="' + p + '"></div>').join('') + '</div>';
  const bar = html.indexOf('<div class="bar no-print">');
  const at = bar >= 0 ? bar : html.lastIndexOf('</body>');
  return at < 0 ? html + block : html.slice(0, at) + block + html.slice(at);
}

// openPdfSheet swaps this for a Share button once the PDF is built.
export const SHARE_SLOT = '<!--share-->';

// The View / Print tab is a separate page: it carries its own copy of the PDF
// for Share, and a Sign button on each signature line. After signing there,
// Share asks the app tab (window.opener) to rebuild the PDF from this page.
export function withShareButton(html, pdfDataUrl, fileName, text) {
  const data = JSON.stringify({ pdf: pdfDataUrl, name: fileName, text: String(text || ''), picsCss: PICS_CSS }).replace(/</g, '\\u003c');
  return html.replace(SHARE_SLOT, '<button type="button" id="shareBtn" style="background:#25D366">📤 Share</button>'
    + '<script>window.__slip=' + data + ';' + VIEW_SIGN_JS + '</script>');
}

// Same idea for the Udhar statement page: its WhatsApp buttons are text links
// until the PDF is built, then they send the PDF alone, with no text.
export const WA_PDF_SLOT = '<!--wa-pdf-->';
export function withWaPdf(html, pdfDataUrl, fileName) {
  const data = JSON.stringify({ pdf: pdfDataUrl, name: fileName }).replace(/</g, '\\u003c');
  return html.replace(WA_PDF_SLOT, () => '<script>(' + waPdfPage + ')(' + data + ')</script>');
}
// Runs in the statement page. Kept synchronous up to navigator.share: iPhones
// refuse to open the share menu once the tap has been awaited past.
const waPdfPage = `function(D){
  var raw=atob(D.pdf.split(',')[1]), n=raw.length, bytes=new Uint8Array(n);
  while(n--) bytes[n]=raw.charCodeAt(n);
  var file=new File([bytes],D.name,{type:'application/pdf'});
  var phone=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent), can=false;
  try{ can=phone&&!!navigator.share&&navigator.canShare({files:[file]}); }catch(e){}
  function save(){ var u=URL.createObjectURL(file), a=document.createElement('a'); a.href=u; a.download=D.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(u);},60000); }
  document.querySelectorAll('.btn-wa').forEach(function(b){
    b.textContent='📤 Share PDF / پی ڈی ایف بھیجیں';
    var chat=b.href.split('?')[0]; b.href=chat;
    b.addEventListener('click',function(e){
      if(!can){ save(); if(!/\\d$/.test(chat)) e.preventDefault(); return; }
      e.preventDefault();
      navigator.share({files:[file]}).catch(function(err){ if(err&&err.name!=='AbortError') save(); });
    });
  });
}`;

const VIEW_SIGN_JS = "(function(){\nvar D=window.__slip, sigs={}, dirty=false;\nvar css=document.createElement('style');\ncss.textContent='.signbtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(100% + 10px);padding:7px 14px;border-radius:9px;border:1.5px dashed #0f6b4b;background:#eaf5ee;color:#0f6b4b;font:800 13px system-ui,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer;white-space:nowrap}'\n+'.signbtn.done{left:auto;right:0;transform:none;bottom:calc(100% + 40px);padding:2px 8px;font-size:11px;border-style:solid;background:#fff}'\n+'#padWrap{position:fixed;inset:0;background:rgba(26,43,31,.6);display:flex;align-items:center;justify-content:center;z-index:99;padding:12px}'\n+'#padBox{background:#fff;border-radius:16px;padding:16px;width:100%;max-width:640px;font-family:system-ui,sans-serif}'\n+'#padBox canvas{width:100%;height:260px;border:1.5px dashed #cfd8cf;border-radius:10px;touch-action:none;display:block}'\n+'#padBox .row{display:flex;gap:8px;margin-top:10px}#padBox .row button{flex:1;height:46px;border-radius:11px;border:1px solid #e3dfd0;background:#fff;font-weight:800;font-size:15px;cursor:pointer}'\n+'#padBox .row .ok{background:#0f6b4b;color:#fff;border:0}';\ndocument.head.appendChild(css);\nfunction label(el){ var ur=el.querySelector('.ur'); return el.textContent.replace(ur?ur.textContent:'','').replace(/↺ Redo|✍️ Sign/,'').trim(); }\nfunction pad(i, el, btn){\n  var w=document.createElement('div'); w.id='padWrap'; w.className='no-print';\n  w.innerHTML='<div id=\"padBox\"><div style=\"font-weight:800;font-size:16px;margin-bottom:8px\">✍️ '+label(el)+' — sign here / یہاں دستخط کریں<\\/div><canvas><\\/canvas><div class=\"row\"><button type=\"button\" class=\"clr\">Clear<\\/button><button type=\"button\" class=\"cn\">Cancel<\\/button><button type=\"button\" class=\"ok\">Done ✓<\\/button><\\/div><\\/div>';\n  document.body.appendChild(w);\n  var cv=w.querySelector('canvas'), r=window.devicePixelRatio||1; cv.width=cv.offsetWidth*r; cv.height=cv.offsetHeight*r;\n  var c=cv.getContext('2d'); c.scale(r,r); c.lineWidth=2.4; c.lineCap='round'; c.lineJoin='round'; c.strokeStyle='#111';\n  var down=false, drawn=false;\n  function pt(e){var b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];}\n  cv.onpointerdown=function(e){down=true;cv.setPointerCapture(e.pointerId);var p=pt(e);c.beginPath();c.moveTo(p[0],p[1]);};\n  cv.onpointermove=function(e){if(!down)return;var p=pt(e);c.lineTo(p[0],p[1]);c.stroke();drawn=true;};\n  cv.onpointerup=cv.onpointercancel=function(){down=false;};\n  w.querySelector('.clr').onclick=function(){c.clearRect(0,0,cv.width,cv.height);drawn=false;};\n  w.querySelector('.cn').onclick=function(){w.remove();};\n  w.querySelector('.ok').onclick=function(){\n    if(!drawn){alert('Sign in the box first. / پہلے دستخط کریں');return;}\n    var url=cv.toDataURL('image/png'), img=el.querySelector('.sigimg');\n    if(!img){img=document.createElement('img');img.className='sigimg';img.alt='';el.insertBefore(img,el.firstChild);}\n    img.src=url; sigs[i]=url; dirty=true; btn.textContent='↺ Redo'; btn.classList.add('done'); w.remove();\n  };\n}\ndocument.querySelectorAll('.sig').forEach(function(el,i){\n  var b=document.createElement('button'); b.type='button'; b.className='signbtn no-print';\n  var signed=!!el.querySelector('.sigimg'); b.textContent=signed?'↺ Redo':'✍️ Sign'; if(signed)b.classList.add('done');\n  b.onclick=function(){pad(i,el,b);}; el.appendChild(b);\n});\nfunction file(u){return fetch(u).then(function(r){return r.blob();}).then(function(b){return new File([b],D.name,{type:'application/pdf'});});}\nfunction fresh(){\n  if(!dirty) return Promise.resolve(D.pdf);\n  var app=window.opener; if(!app||app.closed) return Promise.reject(new Error('closed'));\n  var pg=document.querySelector('.page'), hd=document.head.cloneNode(true);\n  hd.querySelectorAll('script').forEach(function(x){x.remove();});\n  var html='<!DOCTYPE html><html><head>'+hd.innerHTML+'<\/head><body>'+(pg?pg.outerHTML+(pics&&pics.querySelector('img')?pics.outerHTML:''):document.body.innerHTML)+'<\/body><\/html>';\n  return new Promise(function(res,rej){\n    var t=setTimeout(function(){window.removeEventListener('message',on);rej(new Error('timeout'));},60000);\n    function on(e){ if(e.origin!==location.origin||!e.data||e.data.type!=='aqsat-pdf')return; clearTimeout(t); window.removeEventListener('message',on); D.pdf=e.data.dataUrl; dirty=false; res(D.pdf); }\n    window.addEventListener('message',on);\n    app.postMessage({type:'aqsat-view-pdf',html:html,name:D.name},location.origin);\n  });\n}\nvar stamps=[].slice.call(document.querySelectorAll('.stamp')), bar=document.querySelector('.bar');\nvar sbtns=stamps.map(function(st){\n  var b=document.createElement('button'); b.type='button'; b.style.background='#2b45b8';\n  b.onclick=function(){ var on=st.classList.contains('off'); stamps.forEach(function(x){x.classList.add('off');}); if(on) st.classList.remove('off'); dirty=true; slab(); };\n  bar.insertBefore(b,document.getElementById('shareBtn')); return b;\n});\nfunction slab(){ stamps.forEach(function(st,i){ var n=st.getAttribute('data-label'); sbtns[i].textContent=(st.classList.contains('off')?'🔵 ':'✓ ')+n; }); }\nslab();\nvar pics=document.querySelector('.pics');\ncss.textContent+=D.picsCss+'.pic .rm{position:absolute;top:22px;right:38px;padding:6px 12px;border:0;border-radius:8px;background:#a4362b;color:#fff;font:800 13px system-ui,sans-serif;cursor:pointer}';\nfunction rm(el){ var b=document.createElement('button'); b.type='button'; b.className='rm no-print'; b.textContent='✕ Remove'; b.onclick=function(){el.remove();dirty=true;}; el.appendChild(b); }\ndocument.querySelectorAll('.pic').forEach(rm);\nfunction shrink(f){ return new Promise(function(res,rej){ var u=URL.createObjectURL(f), i=new Image(); i.onerror=function(){URL.revokeObjectURL(u);rej(f.name);}; i.onload=function(){ var k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)), c=document.createElement('canvas'); c.width=Math.round(i.naturalWidth*k); c.height=Math.round(i.naturalHeight*k); var g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(i,0,0,c.width,c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg',0.82)); }; i.src=u; }); }\nvar inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.multiple=true; inp.style.display='none'; bar.appendChild(inp);\nvar pb=document.createElement('button'); pb.type='button'; pb.textContent='📷 Picture'; pb.onclick=function(){inp.click();}; bar.insertBefore(pb,document.getElementById('shareBtn'));\ninp.onchange=async function(){\n  var fs=[].slice.call(inp.files); inp.value='';\n  for(var n=0;n<fs.length;n++){\n    try{\n      var u=await shrink(fs[n]);\n      if(!pics){pics=document.createElement('div');pics.className='pics';bar.parentNode.insertBefore(pics,bar);}\n      var d=document.createElement('div'), im=document.createElement('img'); d.className='pic'; im.alt=''; im.src=u; d.appendChild(im); rm(d); pics.appendChild(d); dirty=true;\n    }catch(e){alert('Could not open this picture: '+fs[n].name);}\n  }\n};\nvar sb=document.getElementById('shareBtn');\nsb.onclick=async function(){\n  var old=sb.textContent; sb.textContent='Making PDF…'; sb.disabled=true;\n  try{\n    var f=await file(await fresh());\n    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share(D.text?{files:[f],title:D.name,text:D.text}:{files:[f],title:D.name})}catch(e){}}\n    else{var a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();}\n  }catch(e){alert('Keep the app tab open to share the signed PDF — or use Print → Save as PDF.\\nسائن شدہ پی ڈی ایف کے لیے ایپ والا ٹیب کھلا رکھیں۔');}\n  sb.textContent=old; sb.disabled=false;\n};\n})();\n";

function doc(title, body) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + esc(title) + '</title>'
    + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;700&family=JetBrains+Mono:wght@500;700&display=swap">'
    + '<style>' + CSS + '</style></head><body><div class="page">' + body + '</div>'
    + '<div class="bar no-print">' + SHARE_SLOT + '<button type="button" onclick="window.print()">🖨 Print</button></div>'
    + '</body></html>';
}

function header(shop) {
  const contacts = (shop.contacts || []).filter(c => c && (c.name || c.phone));
  return '<div class="hdr">'
    + (shop.photo ? '<img class="photo-p" src="' + esc(shop.photo) + '" alt="">' : shop.logoUrl ? '<div class="logo"><img src="' + esc(shop.logoUrl) + '" alt=""></div>' : '')
    + '<div style="flex:1;min-width:0"><div class="biz">' + esc(shop.name) + '</div>'
    + '<div class="tag">' + esc(shop.tagline || DEFAULT_TAGLINE) + '</div>'
    + (shop.address ? '<div class="addr">' + esc(shop.address) + '</div>' : '')
    + '</div></div>'
    + (contacts.length ? '<div class="contacts">' + contacts.map(c =>
      '<div class="contact"><div class="role">' + esc(c.role) + '</div><div class="n">' + esc(c.name) + '</div><div class="p mono">' + esc(fmtPhone(c.phone)) + '</div></div>').join('') + '</div>' : '');
}

function titleBar(en, ur, no, date, badge) {
  return '<div class="titlebar">'
    + '<div class="doc"><span class="en">' + esc(en) + '</span><span class="ur">' + esc(ur) + '</span>' + (badge || '') + '</div>'
    + '<div class="box"><div class="lbl">No.</div><div class="val mono">' + esc(no) + '</div></div>'
    + '<div class="box"><div class="lbl">Date</div><div class="val">' + esc(date) + '</div></div>'
    + '</div>';
}

const field = (label, value, ur) => '<div class="f"><div class="lbl">' + esc(label) + '</div><div class="line"><span>' + esc(value) + '</span>' + (ur ? '<span class="ur">' + esc(ur) + '</span>' : '') + '</div></div>';
const bi = (t) => { const [en, ur] = String(t).split(' / '); return esc(en) + (ur ? ' / <span class="u">' + esc(ur) + '</span>' : ''); };
const sec = (title) => '<div class="sec-h"><i></i>' + bi(title) + '</div>';
const sigs = (labels, shop) => '<div class="sigs" style="grid-template-columns:repeat(' + labels.length + ',1fr)">' + stampHtml(shop)
  + labels.map(([en, ur], i) => '<div class="sig"><!--sig:' + i + ':' + esc(en).replace(/-->/g, '') + '-->' + esc(en) + (ur ? '<span class="ur">' + esc(ur) + '</span>' : '') + '</div>').join('') + '</div>';
const footer = (note, copy) => '<div class="foot"><span>Errors &amp; omissions excepted' + (note ? ' · ' + esc(note) : '') + '</span>' + (copy ? '<span class="copy">' + esc(copy) + '</span>' : '') + '</div>';

/**
 * d = { shop, no, date, status, customer:{name,nameUr,fatherName,cnic,phone,address},
 *   itemType:'mobile'|'car'|'bike'|'other', otherLabel, desc, qty, rate,
 *   ids:{imei1,imei2,serial,chassis,engine}, kind:'phone'|'vehicle'|'other',
 *   plan:{totalBill,advance,balance,count,each,every,firstDue,nextDue,paid,paidCount,remaining},
 *   schedule:[{n,dueDate,amount,paid,paidDate,amountPaid,late}], guarantor, soldBy, agreementAt, generatedAt }
 */
export function planSlipHtml(d) {
  const c = d.customer || {};
  const p = d.plan || {};
  const g = d.guarantor || {};
  const tick = (key, label) => '<span class="tick"><span class="cb' + (d.itemType === key ? ' on' : '') + '">' + (d.itemType === key ? '✓' : '') + '</span>' + esc(label) + '</span>';
  const badge = d.status === 'completed' ? '<span class="badge b-done">Completed</span>'
    : d.status === 'overdue' ? '<span class="badge b-late">Overdue</span>' : '<span class="badge b-active">Active</span>';

  const ids = d.kind === 'phone'
    ? '<div class="idbox"><div class="lbl">IMEI · Phone</div><div class="val mono">' + esc(d.ids.imei1 || d.ids.imei2) + '</div></div>'
    : d.kind === 'vehicle'
      ? '<div class="idbox pink"><div class="lbl">Chassis No. · Vehicle</div><div class="val mono">' + esc(d.ids.chassis) + '</div></div>'
        + '<div class="idbox pink"><div class="lbl">Engine No. · Vehicle</div><div class="val mono">' + esc(d.ids.engine) + '</div></div>'
      : '<div class="idbox"><div class="lbl">Serial No.</div><div class="val mono">' + esc(d.ids.serial) + '</div></div><div></div>';

  const rows = (list) => '<table><thead><tr><th>#</th><th>Due date</th><th class="r">Amount</th><th>Status</th></tr></thead><tbody>'
    + list.map(s => '<tr><td class="mono">' + esc(s.n) + '</td><td>' + esc(fmtDate(s.dueDate)) + '</td><td class="r mono">' + esc(money(s.paid ? (s.amountPaid != null ? s.amountPaid : s.amount) : s.amount)) + '</td>'
      + '<td>' + (s.paid ? '<span class="paid">✓ Paid ' + esc(fmtDate(s.paidDate)) + '</span>' : s.late ? '<span class="late">Late</span>' : '<span class="mut">Due</span>') + '</td></tr>').join('')
    + '</tbody></table>';
  const sched = d.schedule || [];
  const half = Math.ceil(sched.length / 2);

  const terms = d.kind === 'phone' ? [...SLIP_TERMS, LOCK_CLAUSE] : SLIP_TERMS;

  const body = header(d.shop)
    + titleBar('Installment Bill', 'قسط بل', d.no, fmtDate(d.date), badge)
    + '<div class="sec">' + sec('Customer / خریدار')
    + '<div class="grid g2">' + field('Name', c.name, c.nameUr) + field('Mobile', fmtPhone(c.phone)) + field('S/O', c.fatherName) + field('CNIC', fmtCnic(c.cnic)) + '</div>'
    + field('Address', c.address) + '</div>'
    + '<div class="ticks"><span class="lbl" style="margin-right:4px">Item type</span>' + tick('mobile', 'MOBILE') + tick('car', 'CAR') + tick('bike', 'BIKE') + tick('other', 'OTHER' + (d.itemType === 'other' && d.otherLabel ? ' · ' + String(d.otherLabel).toUpperCase() : '')) + '</div>'
    + '<table class="tbl"><thead><tr><th style="width:70px">Qty</th><th>Model / Description</th><th class="r" style="width:150px">Rate</th><th class="r" style="width:150px">Amount</th></tr></thead>'
    + '<tbody><tr><td class="mono">' + esc(d.qty || 1) + '</td><td>' + esc(d.desc) + '</td><td class="r mono">' + esc(money(d.rate)) + '</td><td class="r mono">' + esc(money((d.qty || 1) * d.rate)) + '</td></tr></tbody></table>'
    + '<div class="ids' + (d.kind === 'phone' ? ' one' : '') + '">' + ids + '</div>'
    + '<div class="plan"><div class="plan-h"><span>Installment Plan / <span class="u">قسط پلان</span></span><span>' + esc(p.count) + ' × ' + esc(money(p.each)) + '</span></div>'
    + '<div class="plan-g">'
    + '<div class="cell"><div class="lbl">Total bill</div><div class="val mono">' + esc(money(p.totalBill)) + '</div></div>'
    + '<div class="cell pink"><div class="lbl">Advance</div><div class="val mono">' + esc(money(p.advance)) + '</div></div>'
    + '<div class="cell"><div class="lbl">Balance</div><div class="val mono">' + esc(money(p.balance)) + '</div></div>'
    + '<div class="cell"><div class="lbl">Installment every</div><div class="val">' + esc(p.every) + '</div></div>'
    + '<div class="cell"><div class="lbl">No. of inst.</div><div class="val">' + esc(p.count) + '</div></div>'
    + '<div class="cell pink"><div class="lbl">' + (p.nextDue && p.nextDue !== p.firstDue ? 'Next due date' : 'Due date') + '</div><div class="val">' + esc(fmtDate(p.nextDue || p.firstDue)) + '</div></div>'
    + '</div>'
    + (sched.length ? '<div class="sched"><div>' + rows(sched.slice(0, half)) + '</div><div>' + (sched.length > 1 ? rows(sched.slice(half)) : '') + '</div></div>' : '')
    + '<div class="sum"><span class="paid">Paid: ' + esc(money(p.paid)) + ' (' + esc(p.paidCount) + '/' + esc(p.count) + ')</span><span>Remaining: ' + esc(money(p.remaining)) + '</span></div>'
    + '</div>'
    + '<div class="sec">' + sec('Guarantor / ضامن')
    + '<div class="grid g3">' + field('Name', g.name) + field('Mobile', fmtPhone(g.phone)) + field('CNIC', fmtCnic(g.cnic)) + '</div></div>'
    + '<div class="terms"><div><b>TERMS</b><ol>' + terms.map(t => '<li>' + esc(t.en) + '</li>').join('') + '</ol></div>'
    + '<div class="ur"><b class="u">شرائط</b><ol>' + terms.map(t => '<li>' + esc(t.ur) + '</li>').join('') + '</ol></div></div>'
    + sigs([['G.M.', 'جنرل مینیجر'], ['Customer', 'خریدار'], ['Proprietor', 'پروپرائٹر']], d.shop)
    + footer([d.soldBy ? 'Sold by ' + d.soldBy : '', d.agreementAt ? 'Agreement signed ' + fmtDate(d.agreementAt) : '', 'Printed ' + d.generatedAt].filter(Boolean).join(' · '), 'Customer copy');
  return doc('Bill ' + (d.no || '') + ' — ' + (c.name || ''), body);
}

/**
 * d = { shop, no, date, time, person, phone, direction:'lent'|'borrowed', amount, note,
 *   dueDate, account, category, returnedAmount, returned, partials:[{date,amount}],
 *   partyBalance, photo, generatedAt }
 */
export function udharSlipHtml(d) {
  const gave = d.direction === 'lent';
  const left = Math.max(0, (d.amount || 0) - (d.returnedAmount || 0));
  const bal = d.partyBalance || 0;
  const partials = d.partials || [];
  const body = header(d.shop)
    + titleBar('Udhar Slip', gave ? 'ادھار دیا' : 'ادھار لیا', d.no, fmtDate(d.date) + (d.time ? ' · ' + d.time : ''),
      d.returned ? '<span class="badge b-done">Settled</span>' : '<span class="badge b-active">Open</span>')
    + '<div class="sec">' + sec('Party / فریق')
    + '<div class="grid g2">' + field('Name', d.person) + field('Mobile', fmtPhone(d.phone)) + '</div></div>'
    + '<div class="big ' + (gave ? 'give' : 'got') + '"><div><div class="what">' + (gave ? 'Shop gave · party will return' : 'Party gave · shop will return') + '</div>'
    + '<div class="ur">' + (gave ? 'دکان نے دیا، فریق واپس کرے گا' : 'فریق نے دیا، دکان واپس کرے گی') + '</div></div>'
    + '<div class="amt mono">' + esc(money(d.amount)) + '</div></div>'
    + '<div class="sec"><div class="grid g2">' + field('For / Note', d.note) + field('Due date', fmtDate(d.dueDate)) + field('Account', d.account) + field('Category', d.category) + '</div></div>'
    + '<div class="plan"><div class="plan-h"><span>Settlement / <span class="u">واپسی</span></span><span>' + (d.returned ? 'Settled ✓' : 'Left ' + esc(money(left))) + '</span></div>'
    + '<div class="plan-g">'
    + '<div class="cell"><div class="lbl">Amount</div><div class="val mono">' + esc(money(d.amount)) + '</div></div>'
    + '<div class="cell"><div class="lbl">Returned so far</div><div class="val mono">' + esc(money(d.returnedAmount)) + '</div></div>'
    + '<div class="cell pink"><div class="lbl">Left</div><div class="val mono">' + esc(money(left)) + '</div></div>'
    + '</div>'
    + (partials.length ? '<div class="sched" style="grid-template-columns:1fr"><table><thead><tr><th>Returned on</th><th class="r">Amount</th></tr></thead><tbody>'
      + partials.map(pr => '<tr><td>' + esc(fmtDate(pr.date)) + '</td><td class="r mono">' + esc(money(pr.amount)) + '</td></tr>').join('') + '</tbody></table></div>' : '')
    + '<div class="sum"><span>Overall with ' + esc(d.person) + '</span><span class="' + (bal > 0 ? 'late' : 'paid') + '">'
    + (bal > 0 ? 'You will get ' + esc(money(bal)) : bal < 0 ? 'You will give ' + esc(money(-bal)) : 'All clear ✓') + '</span></div>'
    + '</div>'
    + (d.photo ? '<div class="photo"><div class="lbl" style="margin-bottom:6px">Receipt photo</div><img src="' + esc(d.photo) + '" alt=""></div>' : '')
    + sigs([['Party', 'فریق'], ['Shop', 'دکان']], d.shop)
    + footer('Printed ' + d.generatedAt, 'Party copy');
  return doc('Udhar slip ' + (d.no || '') + ' — ' + (d.person || ''), body);
}

/**
 * d = { shop, no, date, customer:{name,phone}, product, voucherNo, n, count, amount,
 *   account, paid, paidCount, remaining, next:{dueDate,amount}|null, generatedAt }
 */
export function receiptSlipHtml(d) {
  const c = d.customer || {};
  const body = header(d.shop)
    + titleBar('Payment Receipt', 'ادائیگی کی رسید', d.no, fmtDate(d.date), '<span class="badge b-done">Paid</span>')
    + '<div class="sec">' + sec('Customer / خریدار')
    + '<div class="grid g2">' + field('Name', c.name) + field('Mobile', fmtPhone(c.phone)) + field('Product', d.product) + field('Voucher', d.voucherNo) + '</div></div>'
    + '<div class="big got"><div><div class="what">Installment ' + esc(d.n) + ' of ' + esc(d.count) + ' received</div><div class="ur">قسط وصول ہوگئی</div></div>'
    + '<div class="amt mono">' + esc(money(d.amount)) + '</div></div>'
    + '<div class="plan"><div class="plan-h"><span>Plan after this payment</span><span>' + esc(d.account || '') + '</span></div>'
    + '<div class="plan-g">'
    + '<div class="cell"><div class="lbl">Paid so far</div><div class="val mono">' + esc(money(d.paid)) + '</div></div>'
    + '<div class="cell"><div class="lbl">Installments paid</div><div class="val">' + esc(d.paidCount) + ' / ' + esc(d.count) + '</div></div>'
    + '<div class="cell pink"><div class="lbl">Remaining</div><div class="val mono">' + esc(money(d.remaining)) + '</div></div>'
    + '</div>'
    + '<div class="sum"><span>' + '&nbsp;' + '</span><span>'
    + (d.next ? 'Next: ' + esc(money(d.next.amount)) + ' due ' + esc(fmtDate(d.next.dueDate)) : '<span class="paid">All installments paid ✓</span>') + '</span></div>'
    + '</div>'
    + sigs([['Received by', 'وصول کنندہ'], ['Customer', 'خریدار']], d.shop)
    + footer('Printed ' + d.generatedAt, 'Customer copy');
  return doc('Receipt ' + (d.no || '') + ' — ' + (c.name || ''), body);
}

export const REPORT_GROUPS = ['Credit', 'WC', 'Cash'];

// Expenses on the daily report are the ledger net, so they can be either sign:
// spending shows as "− Rs x", a day where ledger income was larger as "+ Rs x".
const net = (x) => (x > 0 ? '− ' + money(x) : x < 0 ? '+ ' + money(-x) : money(0));

// WC lines red; banks, wallets and cash (or anything tied to an app account) blue.
export function reportLineColor(l) {
  const name = String((l && l.label) || '');
  if (/\bwc\b/i.test(name)) return '#c0262d';
  if (l.accountId || /bank|cash|paisa|wallet|wallat|jazz/i.test(name)) return '#1d4ed8';
  return '#1a2b1f';
}

/**
 * d = { shop, no, date, lines:[{label, group, amount}], day:{work, expenses, cash},
 *   kpis:{saleValue, collected, outstanding, dueToday, receivedToday, upcoming7, overdue, activePlans}, by, generatedAt }
 */
export function dailyReportHtml(d) {
  const lines = d.lines || [];
  const total = lines.reduce((a, l) => a + (Number(l.amount) || 0), 0);
  const groups = REPORT_GROUPS.map(g => ({ g, sum: lines.filter(l => l.group === g).reduce((a, l) => a + (Number(l.amount) || 0), 0) })).filter(x => x.sum);
  const k = d.kpis || {};
  const day = d.day || {};
  const tile = (lbl, val, cls) => '<div class="cell' + (cls ? ' ' + cls : '') + '"><div class="lbl">' + esc(lbl) + '</div><div class="val mono">' + esc(val) + '</div></div>';
  const body = header(d.shop)
    + titleBar('Daily Report', 'روزانہ رپورٹ', d.no, fmtDate(d.date) + (d.time ? ' · ' + d.time : ''), '<span class="badge b-done">Original</span>')
    + '<div class="plan"><div class="plan-h"><span>Balances / <span class="u">بیلنس</span></span><span>' + esc(lines.length) + ' accounts</span></div>'
    + '<table class="tbl" style="margin:0;border:0;border-radius:0"><tbody>'
    + lines.map(l => '<tr style="color:' + reportLineColor(l) + '"><td>' + esc(l.label) + ' <span class="mut" style="font-size:11px;font-weight:700;letter-spacing:.1em">' + esc(String(l.group || '').toUpperCase()) + '</span></td><td class="r mono">' + esc(money(l.amount)) + '</td></tr>').join('')
    + '</tbody></table>'
    + '<div class="sum" style="font-size:15px"><span>Total</span><span class="mono">' + esc(money(total)) + '</span></div></div>'
    + '<div class="ids" style="grid-template-columns:1fr 1fr;gap:14px;margin-top:14px">'
    + '<div class="plan" style="margin:0"><div class="plan-h"><span>' + esc(fmtDate(d.date)) + '</span><span>Day</span></div>'
    + '<div class="plan-g" style="grid-template-columns:1fr">'
    + tile('Work (profit on sales)', money(day.work)) + tile('Expenses (ledger net)', net(day.expenses), 'pink') + tile('Cash (net profit)', money(day.cash))
    + '</div></div>'
    + '<div class="plan" style="margin:0"><div class="plan-h"><span>Summary</span><span>Total</span></div>'
    + '<div class="plan-g" style="grid-template-columns:1fr">'
    + groups.map(x => tile(x.g, money(x.sum))).join('')
    + '</div><div class="sum" style="font-size:15px"><span>Total</span><span class="mono">' + esc(money(total)) + '</span></div></div>'
    + '</div>'
    + (d.month && d.month.length > 1 ? '<div class="plan"><div class="plan-h"><span>Month so far / <span class="u">اس مہینے</span></span><span>' + esc(d.month.length) + ' days</span></div>'
      + '<div class="sched" style="grid-template-columns:1fr;padding-top:2px"><table><thead><tr><th>Date</th><th class="r">Work</th><th class="r">Expenses</th><th class="r">Cash</th><th class="r">Month cash</th></tr></thead><tbody>'
      + d.month.map(r => '<tr' + (r.date === d.date ? ' style="background:#eef4ef;font-weight:700"' : '') + '><td>' + esc(fmtDate(r.date)) + '</td><td class="r mono">' + esc(money(r.work)) + '</td><td class="r mono late">' + (r.expenses ? esc(net(r.expenses)) : '<span class="mut">—</span>') + '</td><td class="r mono">' + esc(money(r.cash)) + '</td><td class="r mono paid">' + esc(money(r.running)) + '</td></tr>').join('')
      + '</tbody></table></div>'
      + '<div class="sum" style="font-size:14px"><span>Month total · Work ' + esc(money(d.monthTotal.work)) + ' · <span class="late">Expenses ' + esc(net(d.monthTotal.expenses)) + '</span></span><span class="paid mono">Cash ' + esc(money(d.monthTotal.cash)) + '</span></div></div>' : '')
    + '<div class="plan"><div class="plan-h"><span>Installments / <span class="u">اقساط</span></span><span>' + esc(k.activePlans || 0) + ' active plans</span></div>'
    + '<div class="plan-g">'
    + tile('Sale value', money(k.saleValue)) + tile('Collected', money(k.collected)) + tile('Still to collect', money(k.outstanding))
    + tile('Due today', money(k.dueToday)) + tile('Upcoming 7 days', money(k.upcoming7)) + tile('Overdue', money(k.overdue), 'pink')
    + '</div>'
    + (k.receivedToday ? '<div class="sum"><span>Received on this day</span><span class="paid mono">' + esc(money(k.receivedToday)) + '</span></div>' : '')
    + '</div>'
    + sigs([['Prepared by', 'تیار کنندہ'], ['Proprietor', 'پروپرائٹر']], d.shop)
    + footer([d.by ? 'By ' + d.by : '', 'Printed ' + d.generatedAt].filter(Boolean).join(' · '), 'Original');
  return doc('Daily report ' + fmtDate(d.date), body);
}

export function dailyReportText(d) {
  const lines = d.lines || [];
  const total = lines.reduce((a, l) => a + (Number(l.amount) || 0), 0);
  const k = d.kpis || {};
  const day = d.day || {};
  const out = ['*' + d.shop.name + ' — Daily Report*', fmtDate(d.date) + (d.time ? ' · ' + d.time : ''), ''];
  lines.forEach(l => out.push(l.label + ': ' + money(l.amount)));
  out.push('*Total: ' + money(total) + '*', '');
  REPORT_GROUPS.forEach(g => {
    const s = lines.filter(l => l.group === g).reduce((a, l) => a + (Number(l.amount) || 0), 0);
    if (s) out.push(g + ': ' + money(s));
  });
  out.push('', 'Work (profit): ' + money(day.work), 'Expenses: ' + net(day.expenses), 'Cash: ' + money(day.cash), '');
  if (d.monthTotal && d.month && d.month.length > 1) {
    out.push('*Month so far (' + d.month.length + ' days)*');
    d.month.forEach(r => out.push(fmtDate(r.date) + ': ' + money(r.work) + (r.expenses ? ' ' + net(r.expenses) : '') + ' = ' + money(r.cash)));
    out.push('*Month: Work ' + money(d.monthTotal.work) + ' · Expenses ' + net(d.monthTotal.expenses) + ' · Cash ' + money(d.monthTotal.cash) + '*', '');
  }
  out.push('Sale value: ' + money(k.saleValue), 'Collected: ' + money(k.collected), 'Still to collect: ' + money(k.outstanding), '');
  out.push('Due today: ' + money(k.dueToday), 'Upcoming 7 days: ' + money(k.upcoming7), 'Overdue: ' + money(k.overdue));
  return out.join('\n');
}

// One row per balance line, matched by id or name between the last closing and this one.
export function balanceRows(opening, lines) {
  const end = [...(lines || [])];
  const same = (a, b) => a.id === b.id || String(a.label).trim().toLowerCase() === String(b.label).trim().toLowerCase();
  const rows = [];
  ((opening && opening.lines) || []).forEach(o => {
    const i = end.findIndex(l => same(l, o));
    const e = i < 0 ? null : end.splice(i, 1)[0];
    rows.push({ label: (e || o).label, start: o.amount, end: e ? e.amount : null });
  });
  end.forEach(e => rows.push({ label: e.label, start: null, end: e.amount }));
  return rows.map(r => ({ ...r, change: r.start == null || r.end == null ? null : r.end - r.start }));
}

/** d = { shop, period, saved, closedAt, by, opening, lines, note, figures, generatedAt } */
export function closingHtml(d) {
  const f = d.figures, p = d.period, year = p.kind === 'year';
  const rows = balanceRows(d.opening, d.lines);
  const written = (d.lines || []).some(l => l.amount != null);
  const total = (d.lines || []).reduce((a, l) => a + (Number(l.amount) || 0), 0);
  const tile = (lbl, val, cls) => '<div class="cell' + (cls ? ' ' + cls : '') + '"><div class="lbl">' + bi(lbl) + '</div><div class="val mono">' + esc(val) + '</div></div>';
  const signed = n => (n > 0 ? '+ ' : n < 0 ? '− ' : '') + money(Math.abs(n));
  const head = (t, right) => '<div class="plan-h"><span>' + bi(t) + '</span><span>' + esc(right || '') + '</span></div>';
  const num = (n, cls) => '<td class="r mono' + (cls ? ' ' + cls : '') + '">' + (n == null ? '' : esc(money(n))) + '</td>';
  const table = (ths, trs) => '<div class="sched" style="grid-template-columns:1fr;padding-top:2px"><table><thead><tr>' + ths.map((t, i) => '<th' + (i ? ' style="text-align:right"' : '') + '>' + esc(t) + '</th>').join('') + '</tr></thead><tbody>' + trs.join('') + '</tbody></table></div>';
  const ch = n => '<td class="r mono ' + (n < 0 ? 'late' : 'paid') + '">' + (n == null ? '' : esc(signed(n))) + '</td>';
  const body = header(d.shop)
    + titleBar(year ? 'Yearly Closing' : 'Monthly Closing', year ? 'سالانہ حساب' : 'ماہانہ حساب', p.key.replace('-', ''), p.label, '<span class="badge ' + (d.saved ? 'b-done">Closed' : 'b-active">Not closed') + '</span>')
    + '<div class="plan">' + head('What we had and what we have / کیا تھا اور کیا ہے', d.opening ? 'Start: ' + d.opening.label + ' closing' : '')
    + (rows.length ? table(['Account', 'At start', d.saved ? 'At closing' : 'Now', 'Change'], rows.map(r => '<tr><td>' + esc(r.label) + '</td>' + num(r.start) + num(r.end) + ch(r.change) + '</tr>'))
      + '<div class="sum" style="font-size:15px"><span>Total' + (d.opening ? ' at start <span class="mono">' + esc(money(d.opening.total)) + '</span>' : '') + '</span><span class="mono">' + (written ? esc(money(total)) + (d.opening ? ' <span class="' + (total < d.opening.total ? 'late' : 'paid') + '">(' + esc(signed(total - d.opening.total)) + ')</span>' : '') : '') + '</span></div>'
      : '<div class="sum"><span class="mut">No balances are saved for this ' + (year ? 'year' : 'month') + '.</span></div>')
    + (d.opening ? '' : '<div class="sum"><span class="mut">No earlier closing, so the starting amounts are not known.</span></div>') + '</div>'
    + '<div class="plan">' + head('What we did / کیا کیا', 'Up to ' + fmtDate(f.until)) + '<div class="plan-g">'
    + tile('Plans sold / فروخت', f.sold.count) + tile('Sale value / کل فروخت', money(f.sold.value)) + tile('Profit on sales / منافع', money(f.sold.profit))
    + tile('Installments received / اقساط', money(f.installments.amount)) + tile('Advance received / ایڈوانس', money(f.advance)) + tile('Other income / دیگر آمدنی', money(f.income))
    + '</div><div class="sum" style="font-size:14px"><span class="late">Expenses <span class="mono">' + esc(money(f.expense)) + '</span></span><span class="' + (f.net < 0 ? 'late' : 'paid') + '">Profit after expenses <span class="mono">' + esc(money(f.net)) + '</span></span></div></div>'
    + '<div class="plan">' + head('What was not done / کیا نہیں ہوا', 'Up to ' + fmtDate(f.until)) + '<div class="plan-g">'
    + tile('Installments due / واجب', money(f.due.amount)) + tile('Received from these / وصول', money(f.due.paid)) + tile('Not received / وصول نہیں ہوا', money(f.due.miss), 'pink')
    + '</div>' + (f.due.short ? '<div class="sum"><span>Marked paid but money was short</span><span class="late mono">' + esc(money(f.due.short)) + '</span></div>' : '')
    + (f.late.length ? table(['Customer', 'Plan', 'Installments', 'Not received'], [...f.late.map(l => '<tr><td>' + esc(l.name) + '</td><td class="r mono">' + esc(l.voucher) + '</td><td class="r mono">' + l.count + '</td>' + num(l.amount, 'late') + '</tr>'),
      ...(f.lateMore.count ? ['<tr><td>' + f.lateMore.count + ' more</td><td></td><td></td>' + num(f.lateMore.amount, 'late') + '</tr>'] : [])]) : '') + '</div>'
    + (f.expenses.length ? '<div class="plan">' + head('Expenses / اخراجات', money(f.expense)) + table(['Category', 'Amount'], f.expenses.map(e => '<tr><td>' + esc(e.label) + '</td>' + num(e.amount) + '</tr>')) + '</div>' : '')
    + (year && f.months.length ? '<div class="plan">' + head('Month by month / ماہ بہ ماہ', '') + table(['Month', 'Plans', 'Profit', 'Received', 'Expenses', 'After expenses'], f.months.map(m => '<tr><td>' + esc(m.label) + '</td><td class="r mono">' + m.sold + '</td>' + num(m.profit) + num(m.got) + num(m.spent, 'late') + num(m.net, m.net < 0 ? 'late' : 'paid') + '</tr>')) + '</div>' : '')
    + '<div class="plan">' + head('Still to collect / باقی وصولی', 'On ' + fmtDate(f.until)) + '<div class="plan-g">'
    + tile('Left on plans / اقساط باقی', money(f.left)) + tile('Udhar given / اُدھار دیا', money(f.udhar.given)) + tile('Udhar received / اُدھار واپس', money(f.udhar.got))
    + '</div><div class="sum"><span class="mut">Many plans are also in the Udhar Book, so these are not added together.</span></div></div>'
    + (d.note ? '<div class="sec">' + sec('Note / نوٹ') + '<div style="white-space:pre-wrap;font-size:13.5px">' + esc(d.note) + '</div></div>' : '')
    + sigs([['Prepared by', 'تیار کنندہ'], ['Proprietor', 'پروپرائٹر']], d.shop)
    + footer([d.saved ? 'Closed ' + fmtDate(d.closedOn) + (d.by ? ' by ' + d.by : '') : 'Not closed, figures can still change', 'Printed ' + d.generatedAt].join(' · '), 'Original');
  return doc((year ? 'Yearly closing ' : 'Monthly closing ') + p.label, body);
}
