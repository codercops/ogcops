import { HTML_ENTITIES } from './html-entities';
export interface MetaTags {
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageWidth?: string;
  ogImageHeight?: string;
  ogUrl?: string;
  ogType?: string;
  ogSiteName?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  twitterSite?: string;
  twitterCreator?: string;
  favicon?: string;
  canonical?: string;
  themeColor?: string;
  [key: string]: string | undefined;
}

/**
 * Fetch and parse meta tags from a URL.
 */
export async function fetchMetaTags(url: string): Promise<MetaTags> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'OGCOPS-Preview-Bot/1.0 (+https://og.codercops.com)',
      'Accept': 'text/html',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch URL: ${response.status} ${response.statusText}`);
  }

  const html = await response.text();
  return parseMetaTags(html, response.url || url);
}

export function parseMetaTags(html: string, baseUrl: string): MetaTags {
  // Strip HTML comments before any extraction so that commented-out tags are
  // not mistaken for active metadata (issue #389).
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  // Strip script elements before any extraction so that tags inside scripts
  // or JSON-LD do not affect metadata (issue #394).
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');

  const tags: MetaTags = {};
  // twitter:* tags written with `property`. X reads them too, but a `name` tag
  // for the same key wins whatever the order, so they're applied after the loop.
  const twitterFromProperty: MetaTags = {};
  let inFirstImageGroup = false;

  // Extract <title>
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/is);
  if (titleMatch) tags.title = decodeEntities(titleMatch[1]).replace(/[ \t\n\r\f]+/g, ' ').replace(/^ | $/g, '');

  // Extract meta tags
  const metaTags = findTags(html, 'meta');

  // The Open Graph spec defines og:image:url as identical to og:image, so it
  // stands in when the page has no og:image with content (issue #455). Decide
  // before the loop which property starts an image group: if og:image:url
  // could start one too, a url tag sitting between og:image and its width
  // and height would split the group and drop the dimensions.
  const imageProp = metaTags.some((tag) => {
    const attrs = parseAttributes(tag);
    return attrs.property?.toLowerCase() === 'og:image' && !!attrs.content?.trim();
  })
    ? 'og:image'
    : 'og:image:url';

  for (const tag of metaTags) {
    const attrs = parseAttributes(tag);
    if (attrs.content !== undefined) attrs.content = attrs.content.trim();

    // Every image tag starts a new group, even if its content is empty.
    // Dimensions before an image or belonging to later images are ignored.
    if (attrs.property?.toLowerCase() === imageProp) {
      inFirstImageGroup = tags.ogImage === undefined && !!attrs.content;
    }

    // Standard meta (name/content)
    if (attrs.name && attrs.content) {
      const name = attrs.name.toLowerCase();
      if (name === 'description') tags.description = attrs.content;
      if (name === 'theme-color') tags.themeColor = attrs.content;
      readTwitterTag(tags, name, attrs.content, baseUrl);
    }

    // Open Graph and the twitter:* fallback (property/content)
    if (attrs.property && attrs.content) {
      const prop = attrs.property.toLowerCase();
      if (prop === 'og:title') tags.ogTitle = attrs.content;
      if (prop === 'og:description') tags.ogDescription = attrs.content;
      if (prop === imageProp && inFirstImageGroup) tags.ogImage = resolveUrl(attrs.content, baseUrl);
      if (prop === 'og:image:width' && inFirstImageGroup) tags.ogImageWidth = attrs.content;
      if (prop === 'og:image:height' && inFirstImageGroup) tags.ogImageHeight = attrs.content;
      if (prop === 'og:url') tags.ogUrl = attrs.content;
      if (prop === 'og:type') tags.ogType = attrs.content;
      if (prop === 'og:site_name') tags.ogSiteName = attrs.content;
      readTwitterTag(twitterFromProperty, prop, attrs.content, baseUrl);
    }
  }

  for (const [key, value] of Object.entries(twitterFromProperty)) tags[key] ??= value;

  // Extract canonical and favicon. Attribute order varies (`rel` before or
  // after `href`), so match the tag first and read the attributes from it.
  for (const tag of findTags(html, 'link')) {
    const attrs = parseAttributes(tag);
    if (!attrs.rel) continue;
    const rel = attrs.rel.toLowerCase();
    const relTokens = rel.split(/\s+/);

    if (relTokens.includes('canonical') && !tags.canonical && attrs.href) {
      // Resolve like the favicon does, so a relative canonical is stored absolute.
      tags.canonical = resolveUrl(attrs.href, baseUrl);
    }
    // Match a complete relationship token, keeping `apple-touch-icon` excluded.
    if (relTokens.includes('icon') && !tags.favicon && attrs.href) {
      tags.favicon = resolveUrl(attrs.href, baseUrl);
    }
  }

  return tags;
}

function readTwitterTag(target: MetaTags, key: string, content: string, baseUrl: string): void {
  if (key === 'twitter:card') target.twitterCard = content;
  if (key === 'twitter:title') target.twitterTitle = content;
  if (key === 'twitter:description') target.twitterDescription = content;
  if (key === 'twitter:image') target.twitterImage = resolveUrl(content, baseUrl);
  if (key === 'twitter:site') target.twitterSite = content;
  if (key === 'twitter:creator') target.twitterCreator = content;
}

function parseAttributes(str: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  let index = 0;

  while (index < str.length) {
    while (/\s/.test(str[index] ?? '')) index++;
    if (index >= str.length || str[index] === '/') break;

    const nameStart = index;
    while (index < str.length && !/[\s=/>]/.test(str[index])) index++;
    if (nameStart === index) {
      index++;
      continue;
    }

    const name = str.slice(nameStart, index).toLowerCase();
    while (/\s/.test(str[index] ?? '')) index++;

    if (str[index] !== '=') {
      attrs[name] = '';
      continue;
    }

    index++;
    while (/\s/.test(str[index] ?? '')) index++;

    let value = '';
    const quote = str[index];
    if (quote === '"' || quote === "'") {
      index++;
      const valueStart = index;
      while (index < str.length && str[index] !== quote) index++;
      value = str.slice(valueStart, index);
      if (str[index] === quote) index++;
    } else {
      const valueStart = index;
      while (index < str.length && !/[\s>]/.test(str[index])) index++;
      value = str.slice(valueStart, index);
    }

    attrs[name] = decodeEntities(value);
  }

  return attrs;
}

function findTags(html: string, tagName: 'meta' | 'link'): string[] {
  const tags: string[] = [];
  const startPattern = new RegExp(`<${tagName}\\b`, 'gi');
  let match;

  while ((match = startPattern.exec(html)) !== null) {
    let quote: '"' | "'" | undefined;
    let end = match.index + match[0].length;

    for (; end < html.length; end++) {
      const char = html[end];
      if (quote) {
        if (char === quote) quote = undefined;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === '>') {
        tags.push(html.slice(match.index + match[0].length, end));
        startPattern.lastIndex = end + 1;
        break;
      }
    }

    if (end === html.length) break;
  }

  return tags;
}

function decodeEntities(str: string): string {
  return str.replace(/&(#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, (entity, body: string) => {
    if (body[0] !== '#') return Object.hasOwn(HTML_ENTITIES, body) ? HTML_ENTITIES[body] : entity;
    const hex = body[1] === 'x' || body[1] === 'X';
    const code = parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

function resolveUrl(url: string, base: string): string {
  try {
    return new URL(url, base).toString();
  } catch {
    return url;
  }
}
