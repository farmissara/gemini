import DOMPurify from 'dompurify';

const ALLOWED_DOCUMENT_TAGS = [
  'html', 'head', 'body', 'style', 'title',
  'div', 'span', 'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 'small', 'sub', 'sup', 'mark',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'colgroup', 'col', 'caption',
  'img', 'figure', 'figcaption', 'header', 'footer', 'section', 'article', 'main',
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan',
];

const ALLOWED_DOCUMENT_ATTRS = [
  'class', 'id', 'style', 'dir', 'lang',
  'colspan', 'rowspan', 'align', 'valign', 'width', 'height', 'cellpadding', 'cellspacing', 'border',
  'src', 'alt', 'title', 'loading',
  'viewBox', 'xmlns', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'd', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'points', 'transform',
  'font-size', 'font-weight', 'font-family', 'text-anchor', 'dominant-baseline',
];

const SAFE_IMAGE_SRC_REGEX = /^(?:https?:\/\/|\/|data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);base64,)/i;

function sanitizeBasicFallback(rawHtml: string): string {
  return String(rawHtml || '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<(iframe|object|embed|applet|form|meta|base|link)\b[^>]*>.*?<\/\1>/gis, '')
    .replace(/<(iframe|object|embed|applet|form|meta|base|link)\b[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|src|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi, 'src=""');
}

/**
 * Sanitizes HTML rendered inside official MOE document previews so user-entered
 * student/school text can never execute scripts or inject unsafe embeds while
 * retaining A4 tables, typography CSS, and inline SVG school seals/barcodes.
 */
export function sanitizeDocumentHtml(rawHtml: string): string {
  const input = String(rawHtml || '');
  if (!input.trim()) return '';

  const isSyntheticTestDom = Boolean((window as unknown as { happyDOM?: unknown }).happyDOM);
  if (
    typeof window === 'undefined' ||
    isSyntheticTestDom ||
    typeof DOMPurify?.sanitize !== 'function'
  ) {
    return sanitizeBasicFallback(input);
  }

  const purifier = DOMPurify as unknown as {
    isSupported?: boolean;
    sanitize: (dirty: string, cfg?: Record<string, unknown>) => string;
    addHook?: (hookName: string, cb: (node: Element) => void) => void;
    removeHook?: (hookName: string) => void;
  };

  if (purifier.isSupported === false) {
    return sanitizeBasicFallback(input);
  }

  if (typeof purifier.addHook === 'function') {
    purifier.removeHook?.('uponSanitizeAttribute');
    purifier.addHook('uponSanitizeAttribute', (node: Element) => {
      if (node.tagName?.toLowerCase() === 'img' && node.hasAttribute('src')) {
        const srcVal = (node.getAttribute('src') || '').trim();
        if (srcVal && !SAFE_IMAGE_SRC_REGEX.test(srcVal)) {
          node.removeAttribute('src');
        }
      }
    });
  }

  const sanitized = purifier.sanitize(input, {
    ALLOWED_TAGS: ALLOWED_DOCUMENT_TAGS,
    ALLOWED_ATTR: ALLOWED_DOCUMENT_ATTRS,
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'button', 'meta', 'base'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'srcdoc'],
    ALLOW_DATA_ATTR: false,
    FORCE_BODY: false,
  });

  // Defensive fallback in case a polyfilled DOM misses any dangerous payload
  return sanitized.includes('<script') || sanitized.includes('<iframe')
    ? sanitizeBasicFallback(sanitized)
    : sanitized;
}
