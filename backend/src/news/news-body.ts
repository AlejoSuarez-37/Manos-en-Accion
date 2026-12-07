import sanitizeHtml from 'sanitize-html';

const allowedTags = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'hr',
  'a',
];

const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedTags,
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
  },
  allowedSchemes: ['http', 'https'],
  allowedSchemesAppliedToAttributes: ['href'],
  disallowedTagsMode: 'discard',
  transformTags: {
    a: (_tagName, attribs) => ({
      tagName: 'a',
      attribs: {
        ...attribs,
        target: '_blank',
        rel: 'noopener noreferrer',
      },
    }),
  },
};

export const sanitizeNewsBody = (html: string): string =>
  sanitizeHtml(html, sanitizeOptions);

export const hasNewsBodyContent = (html: string): boolean => {
  const plainText = sanitizeHtml(html, {
    allowedTags: [],
    allowedAttributes: {},
  });

  return plainText.replace(/\s+/g, ' ').trim().length > 0;
};

export const newsExcerpt = (html: string, max = 200): string => {
  const text = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, ' ')
    .trim();

  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
};
