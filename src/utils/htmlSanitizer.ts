const ALLOWED_TAGS = new Set([
  'P',
  'DIV',
  'SPAN',
  'BR',
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'SUB',
  'SUP',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'PRE',
  'CODE',
  'HR',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TH',
  'TD',
  'IMG',
  'FONT',
]);

const FORBIDDEN_CONTAINER_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'SVG',
  'MATH',
  'LINK',
  'META',
  'BASE',
  'FORM',
  'INPUT',
  'BUTTON',
  'TEXTAREA',
]);

const SAFE_ALIGN_VALUES = new Set(['left', 'center', 'right', 'justify']);

export function escapeHtmlText(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeImageDataUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  return /^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=]+$/i.test(trimmed);
}

function sanitizeInlineStyle(styleValue: string): string {
  const safeRules: string[] = [];
  const declarations = styleValue.split(';');
  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (!val || /url\s*\(|expression\s*\(|@import/i.test(val)) continue;
    if (
      [
        'color',
        'background',
        'background-color',
        'font-family',
        'font-size',
        'font-weight',
        'font-style',
        'text-align',
        'text-decoration',
        'line-height',
        'white-space',
        'margin',
        'padding',
        'border',
        'border-collapse',
        'border-radius',
        'width',
        'max-width',
      ].includes(prop)
    ) {
      safeRules.push(`${prop}: ${val}`);
    }
  }
  return safeRules.join('; ');
}

function fallbackStripUnsafeHtml(raw: string): string {
  return raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
}

export function sanitizeRichHtml(rawHtml: string): string {
  const input = String(rawHtml || '');
  if (!input.trim()) return '';

  if (typeof DOMParser === 'undefined') {
    return fallbackStripUnsafeHtml(input);
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(input, 'text/html');

    const cleanNode = (node: Node): Node | null => {
      if (node.nodeType === Node.TEXT_NODE) {
        return doc.createTextNode(node.textContent || '');
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return null;
      }

      const el = node as Element;
      const tag = el.tagName.toUpperCase();

      if (FORBIDDEN_CONTAINER_TAGS.has(tag)) {
        return null;
      }

      if (!ALLOWED_TAGS.has(tag)) {
        const frag = doc.createDocumentFragment();
        Array.from(el.childNodes).forEach((child) => {
          const cleaned = cleanNode(child);
          if (cleaned) frag.appendChild(cleaned);
        });
        return frag;
      }

      const cleanEl = doc.createElement(tag.toLowerCase());

      if (tag === 'IMG') {
        const src = el.getAttribute('src') || '';
        if (!isSafeImageDataUrl(src)) {
          return null;
        }
        cleanEl.setAttribute('src', src);
        const alt = el.getAttribute('alt');
        if (alt) cleanEl.setAttribute('alt', alt.slice(0, 200));
      }

      if (tag === 'FONT') {
        const color = el.getAttribute('color');
        if (color && /^#[0-9a-fA-F]{3,8}$|^[a-zA-Z]+$/.test(color.trim())) {
          cleanEl.setAttribute('color', color.trim());
        }
      }

      const align = el.getAttribute('align');
      if (align && SAFE_ALIGN_VALUES.has(align.toLowerCase())) {
        cleanEl.setAttribute('align', align.toLowerCase());
      }

      const styleAttr = el.getAttribute('style');
      if (styleAttr) {
        const safeStyle = sanitizeInlineStyle(styleAttr);
        if (safeStyle) cleanEl.setAttribute('style', safeStyle);
      }

      Array.from(el.childNodes).forEach((child) => {
        const cleaned = cleanNode(child);
        if (cleaned) cleanEl.appendChild(cleaned);
      });

      return cleanEl;
    };

    const container = doc.createElement('div');
    Array.from(doc.body.childNodes).forEach((child) => {
      const cleaned = cleanNode(child);
      if (cleaned) container.appendChild(cleaned);
    });
    return container.innerHTML;
  } catch {
    return fallbackStripUnsafeHtml(input);
  }
}

export function sanitizeCsvCell(value: string | number | undefined | null): string {
  const raw = String(value ?? '');
  const trimmedStart = raw.replace(/^[\s]+/, '');
  const neutralized = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
