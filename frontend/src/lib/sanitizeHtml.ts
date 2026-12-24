const allowedTags = new Set([
  'a',
  'blockquote',
  'br',
  'code',
  'em',
  'figcaption',
  'figure',
  'h2',
  'h3',
  'h4',
  'hr',
  'i',
  'img',
  'li',
  'ol',
  'p',
  'pre',
  'span',
  'strong',
  'u',
  'ul',
]);

const discardWithChildren = new Set(['iframe', 'object', 'script', 'style', 'template']);

const allowedAttributes: Record<string, Set<string>> = {
  a: new Set(['href', 'title', 'target', 'rel']),
  img: new Set(['src', 'alt', 'title', 'width', 'height', 'loading', 'decoding']),
};

const isSafeUrl = (value: string, kind: 'href' | 'src') => {
  const trimmed = value.trim();
  if (!trimmed) return false;

  if (kind === 'href' && (trimmed.startsWith('#') || trimmed.startsWith('/'))) {
    return true;
  }

  try {
    const url = new URL(trimmed, window.location.origin);
    const allowedProtocols = kind === 'href'
      ? ['http:', 'https:', 'mailto:', 'tel:']
      : ['http:', 'https:'];

    return allowedProtocols.includes(url.protocol);
  } catch {
    return false;
  }
};

const unwrapNode = (node: Node) => {
  const parent = node.parentNode;
  if (!parent) return;

  while (node.firstChild) {
    parent.insertBefore(node.firstChild, node);
  }

  parent.removeChild(node);
};

const sanitizeElement = (element: Element) => {
  const tagName = element.tagName.toLowerCase();

  if (discardWithChildren.has(tagName)) {
    element.remove();
    return;
  }

  if (!allowedTags.has(tagName)) {
    unwrapNode(element);
    return;
  }

  Array.from(element.attributes).forEach((attribute) => {
    const name = attribute.name.toLowerCase();
    const value = attribute.value;
    const allowedForTag = allowedAttributes[tagName] ?? new Set<string>();

    if (name.startsWith('on') || name === 'style' || !allowedForTag.has(name)) {
      element.removeAttribute(attribute.name);
      return;
    }

    if ((name === 'href' || name === 'src') && !isSafeUrl(value, name)) {
      element.removeAttribute(attribute.name);
    }
  });

  if (tagName === 'a' && element.getAttribute('href')) {
    element.setAttribute('rel', 'noopener noreferrer');
    if (element.getAttribute('target') === '_blank') {
      element.setAttribute('target', '_blank');
    }
  }

  if (tagName === 'img' && element.getAttribute('src')) {
    element.setAttribute('loading', 'lazy');
    element.setAttribute('decoding', 'async');
  }

  Array.from(element.childNodes).forEach(sanitizeNode);
};

const sanitizeNode = (node: Node) => {
  if (node.nodeType === Node.ELEMENT_NODE) {
    sanitizeElement(node as Element);
    return;
  }

  if (node.nodeType === Node.COMMENT_NODE) {
    node.parentNode?.removeChild(node);
  }
};

export const sanitizeHtml = (html: string | null | undefined) => {
  if (!html || typeof window === 'undefined') return '';

  const template = document.createElement('template');
  template.innerHTML = html;
  Array.from(template.content.childNodes).forEach(sanitizeNode);

  return template.innerHTML;
};
