export function youtubeId(value) {
  if (!value) return '';
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:') return '';
    const host = u.hostname.replace(/^www\./, '');
    const id = host === 'youtu.be' ? u.pathname.slice(1) : ['youtube.com', 'm.youtube.com'].includes(host) ? (u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1]) : '';
    return /^[\w-]{11}$/.test(id || '') ? id : '';
  } catch { return ''; }
}
// Photos uploaded from the admin page are stored in Firestore and referenced as img:<id>.
export const UPLOAD_REF = /^img:[A-Za-z0-9]{1,40}$/;
export function safeImage(value) {
  if (!value) return '';
  if (UPLOAD_REF.test(value)) return value;
  try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
}
let resolver = null;
export function setImageResolver(fn) { resolver = fn; }
// Set an <img> source; uploaded photos are fetched through the resolver.
export function setImageSource(img, src) {
  if (!UPLOAD_REF.test(src)) { img.src = src; return; }
  if (!resolver) return;
  resolver(src.slice(4)).then(url => { if (url) img.src = url; }).catch(() => {});
}
export function readingTime(body) { return Math.max(1, Math.ceil(body.trim().split(/\s+/).filter(Boolean).length / 200)); }
export function validatePost(p) {
  if (!p.title.trim() || p.title.length > 160) throw Error('Title is required (maximum 160 characters).');
  if (!p.excerpt.trim() || p.excerpt.length > 400) throw Error('Summary is required (maximum 400 characters).');
  if (!p.body.trim() || p.body.length > 80000) throw Error('Article is required (maximum 80,000 characters).');
  if (!p.category.trim() || p.category.length > 60) throw Error('Category is required (maximum 60 characters).');
  if (p.coverUrl && !safeImage(p.coverUrl)) throw Error('Cover image must be an uploaded photo or an HTTPS URL.');
  if (p.youtubeUrl && !youtubeId(p.youtubeUrl)) throw Error('Enter a valid YouTube video URL.');
  if (!['draft','published'].includes(p.status)) throw Error('Invalid status.');
  return p;
}
// Render text with DOM APIs: stored HTML is never executed.
// A line like ![Caption](https://example.com/photo.jpg) becomes a captioned photo.
export function imageLine(line) {
  const m = line.trim().match(/^!\[([^\]]*)\]\((\S+)\)$/);
  if (!m) return null;
  const src = safeImage(m[2]);
  return src ? { caption: m[1].trim(), src } : null;
}
export function safeLink(value) {
  try { const u = new URL(value); return ['https:', 'mailto:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
}
// Inline [text](https://link) and **bold**, built as DOM nodes (no HTML parsing).
export function appendInline(el, text) {
  const pattern = /\[([^\]]+)\]\(([^\s)]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0, m;
  while ((m = pattern.exec(text))) {
    el.append(text.slice(last, m.index));
    if (m[3] !== undefined) { const b = document.createElement('strong'); b.textContent = m[3]; el.append(b); }
    else if (safeLink(m[2])) {
      const a = document.createElement('a'); a.textContent = m[1]; a.href = safeLink(m[2]);
      if (a.href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      el.append(a);
    } else el.append(m[0]);
    last = pattern.lastIndex;
  }
  el.append(text.slice(last));
}
export function renderBody(root, body) {
  root.replaceChildren();
  for (const line of body.split('\n')) {
    const image = imageLine(line);
    if (image) {
      const figure = document.createElement('figure'); figure.className = 'article-figure';
      const img = document.createElement('img'); setImageSource(img, image.src); img.alt = image.caption; img.loading = 'lazy'; img.decoding = 'async';
      figure.append(img);
      if (image.caption) { const cap = document.createElement('figcaption'); cap.textContent = image.caption; figure.append(cap); }
      root.append(figure);
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)/);
    const el = document.createElement(heading ? `h${heading[1].length + 1}` : 'p');
    appendInline(el, heading ? heading[2] : line.startsWith('- ') ? `• ${line.slice(2)}` : line);
    root.append(el);
  }
}
