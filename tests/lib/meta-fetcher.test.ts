import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchMetaTags, parseMetaTags } from '@/lib/meta-fetcher';
import { analyzeMeta } from '@/lib/meta-analyzer';
import { resolvePlatformPreviews } from '@/lib/platform-specs';
import { HTML_ENTITIES } from '@/lib/html-entities';

describe('parseMetaTags', () => {
  const base = 'https://example.com/page';

  it.each(['', '   ', '\t\n ', '&nbsp;&#32;'])('treats blank meta content %j as missing', (content) => {
    const tags = parseMetaTags(`
      <title>   </title>
      <meta property="og:title" content="${content}">
      <meta name="description" content="${content}">
      <meta property="og:description" content="${content}">
      <meta property="og:image" content="${content}">
      <meta name="twitter:card" content="${content}">
    `, base);

    expect(tags.ogTitle).toBeUndefined();
    expect(tags.description).toBeUndefined();
    expect(tags.ogDescription).toBeUndefined();
    expect(tags.ogImage).toBeUndefined();
    expect(tags.twitterCard).toBeUndefined();
    expect(analyzeMeta(tags).issues).toEqual(expect.arrayContaining([
      { severity: 'error', tag: 'title', message: 'No page title found' },
      { severity: 'error', tag: 'description', message: 'No meta description found' },
    ]));
  });

  it('trims decoded meta content while preserving internal whitespace', () => {
    const tags = parseMetaTags(`
      <meta property="og:title" content="&nbsp; Hello  world &#32;">
      <meta name="description" content="  A useful description.  ">
      <meta property="og:image" content="  /cover.png  ">
      <meta name="twitter:card" content="  summary_large_image  ">
    `, base);

    expect(tags.ogTitle).toBe('Hello  world');
    expect(tags.description).toBe('A useful description.');
    expect(tags.ogImage).toBe('https://example.com/cover.png');
    expect(tags.twitterCard).toBe('summary_large_image');
  });

  it.each([
    ['1200', '630', '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'],
    [undefined, undefined, ''],
    ['1200', undefined, '<meta property="og:image:width" content="1200">'],
  ])('keeps the first image with only its own dimensions (%s, %s)', (width, height, dimensions) => {
    const tags = parseMetaTags(`
      <meta property="og:image:width" content="999">
      <meta property="og:image:height" content="999">
      <meta property="og:image" content="/first.png">
      ${dimensions}
      <meta property="og:image" content="/second.png">
      <meta property="og:image:width" content="400">
      <meta property="og:image:height" content="300">
    `, base);
    expect(tags.ogImage).toBe('https://example.com/first.png');
    expect(tags.ogImageWidth).toBe(width);
    expect(tags.ogImageHeight).toBe(height);
  });

  it('keeps an apostrophe inside a double-quoted value', () => {
    const tags = parseMetaTags('<meta property="og:title" content="Don\'t Panic">', base);
    expect(tags.ogTitle).toBe("Don't Panic");
  });

  it('keeps double quotes inside a single-quoted value', () => {
    const tags = parseMetaTags(`<meta name='description' content='The "best" guide'>`, base);
    expect(tags.description).toBe('The "best" guide');
  });

  it('decodes the &#039; in a Wikipedia og:title', () => {
    const tags = parseMetaTags(
      '<meta property="og:title" content="The Hitchhiker&#039;s Guide to the Galaxy - Wikipedia">',
      base,
    );
    expect(tags.ogTitle).toBe("The Hitchhiker's Guide to the Galaxy - Wikipedia");
  });

  it('decodes decimal and hex numeric entities', () => {
    const tags = parseMetaTags('<meta name="description" content="It&#8217;s here &#x2014; now">', base);
    expect(tags.description).toBe('It\u2019s here \u2014 now');
  });

  it('decodes &nbsp; to a non-breaking space', () => {
    const tags = parseMetaTags('<meta name="description" content="10&nbsp;km">', base);
    expect(tags.description).toBe('10\u00a0km');
  });

  it('decodes in a single pass, so &amp;lt; becomes &lt;', () => {
    const tags = parseMetaTags('<meta name="description" content="Use &amp;lt;meta&amp;gt; tags">', base);
    expect(tags.description).toBe('Use &lt;meta&gt; tags');
  });

  it('leaves unknown entities as they are', () => {
    const tags = parseMetaTags('<meta name="description" content="a &bogus; b">', base);
    expect(tags.description).toBe('a &bogus; b');
  });

  it('decodes typographic named entities in a title and keeps it under the length limit', () => {
    const tags = parseMetaTags(
      '<title>Don&rsquo;t ship on Fridays &mdash; notes from 200 releases | Acme Blog</title>',
      base,
    );
    expect(tags.title).toBe('Don\u2019t ship on Fridays \u2014 notes from 200 releases | Acme Blog');
    expect(analyzeMeta(tags).issues.some((issue) => issue.tag === 'title')).toBe(false);
  });

  it.each([
    ['&hellip;', '\u2026'], ['&ldquo;', '\u201c'], ['&rdquo;', '\u201d'],
    ['&eacute;', '\u00e9'], ['&Eacute;', '\u00c9'], ['&copy;', '\u00a9'],
    ['&trade;', '\u2122'], ['&euro;', '\u20ac'],
    ['&frac12;', '\u00bd'], ['&sup2;', '\u00b2'], ['&there4;', '\u2234'],
    ['&lang;', '\u27e8'], ['&rang;', '\u27e9'],
  ])('decodes %s in attribute values', (entity, character) => {
    const tags = parseMetaTags(`<meta name="description" content="a ${entity} b">`, base);
    expect(tags.description).toBe(`a ${character} b`);
  });

  it('decodes every table entry in titles and attribute values', () => {
    for (const [name, character] of Object.entries(HTML_ENTITIES)) {
      const title = parseMetaTags(`<title>[&${name};]</title>`, base).title;
      const description = parseMetaTags(`<meta name="description" content="[&${name};]">`, base).description;
      expect(title, name).toBe(`[${character}]`);
      expect(description, name).toBe(`[${character}]`);
    }
  });

  it('covers the 252 HTML 4 names plus apos and the four uppercase names', () => {
    expect(Object.keys(HTML_ENTITIES)).toHaveLength(257);
  });

  it('keeps entity names case-sensitive', () => {
    const tags = parseMetaTags('<meta name="description" content="&eacute; &Eacute; &EACUTE; &Frac12;">', base);
    expect(tags.description).toBe('\u00e9 \u00c9 &EACUTE; &Frac12;');
  });

  it('leaves prototype property names like &constructor;, &toString;, &hasOwnProperty;, and &valueOf; as they are', () => {
    const tags = parseMetaTags(
      '<title>a &constructor; b</title><meta name="description" content="&toString; &hasOwnProperty; &valueOf;">',
      base,
    );
    expect(tags.title).toBe('a &constructor; b');
    expect(tags.description).toBe('&toString; &hasOwnProperty; &valueOf;');
  });

  it('decodes entities in the title', () => {
    const tags = parseMetaTags('<title>Tom &amp; Jerry&#039;s</title>', base);
    expect(tags.title).toBe("Tom & Jerry's");
  });

  it('decodes uppercase named entities &AMP;, &LT;, &GT;, and &QUOT;', () => {
    const tags = parseMetaTags(
      '<title>&LT;Tom &AMP; Jerry &QUOT;Show&QUOT;&GT;</title>',
      base,
    );
    expect(tags.title).toBe('<Tom & Jerry "Show">');
  });

  it('collapses multiline indentation, internal tabs, and double spaces in title while preserving non-ASCII whitespace', () => {
    const tags = parseMetaTags(
      `<title>
             Cutting\t\tcold  starts in&nbsp;half with Fluid   Compute
             | Acme Blog
     </title>`,
      base,
    );
    expect(tags.title).toBe('Cutting cold starts in\u00a0half with Fluid Compute | Acme Blog');

    const boundaryTags = parseMetaTags('<title>&nbsp;Hello world&nbsp;</title>', base);
    expect(boundaryTags.title).toBe('\u00A0Hello world\u00A0');
  });

  it('does not decode uppercase or mixed-case entities that are not valid in HTML', () => {
    const tags = parseMetaTags(
      '<meta name="description" content="&APOS; &NBSP; &Amp;">',
      base,
    );
    expect(tags.description).toBe('&APOS; &NBSP; &Amp;');
  });

  it('parses unquoted meta attributes', () => {
    const tags = parseMetaTags('<meta name=twitter:card content="summary_large_image">', base);
    expect(tags.twitterCard).toBe('summary_large_image');
  });

  it('parses unquoted content values', () => {
    const tags = parseMetaTags('<meta name=description content=Hello>', base);
    expect(tags.description).toBe('Hello');
  });

  it('keeps > inside a double-quoted attribute value', () => {
    const tags = parseMetaTags('<meta property="og:title" content="Tips > Tricks">', base);
    expect(tags.ogTitle).toBe('Tips > Tricks');
  });

  it('keeps > inside a single-quoted attribute value', () => {
    const tags = parseMetaTags(`<meta property='og:title' content='Tips > Tricks'>`, base);
    expect(tags.ogTitle).toBe('Tips > Tricks');
  });
});

describe('parseMetaTags – twitter:* tags written with property (issue #439)', () => {
  const base = 'https://example.com/posts/hello';

  it('reads all six twitter:* tags from property when there is no name version', () => {
    const tags = parseMetaTags(`
      <meta property="twitter:card" content="summary">
      <meta property="twitter:title" content="X title">
      <meta property="twitter:description" content="X description">
      <meta property="twitter:image" content="/x-card.png">
      <meta property="twitter:site" content="@acme">
      <meta property="twitter:creator" content="@jane">
    `, base);

    expect(tags.twitterCard).toBe('summary');
    expect(tags.twitterTitle).toBe('X title');
    expect(tags.twitterDescription).toBe('X description');
    expect(tags.twitterImage).toBe('https://example.com/x-card.png');
    expect(tags.twitterSite).toBe('@acme');
    expect(tags.twitterCreator).toBe('@jane');
  });

  it('matches the property name case-insensitively, like the name version', () => {
    const tags = parseMetaTags('<meta PROPERTY="Twitter:Card" content="summary">', base);
    expect(tags.twitterCard).toBe('summary');
  });

  it('gives the small X card and no missing twitter:card warning for a property-only page', () => {
    const tags = parseMetaTags(`
      <meta property="twitter:card" content="summary">
      <meta property="twitter:title" content="X title">
      <meta property="og:title" content="OG title">
      <meta property="og:description" content="OG description">
      <meta property="og:image" content="https://example.com/og.png">
    `, base);

    expect(analyzeMeta(tags).issues.some((issue) => issue.tag === 'twitter:card')).toBe(false);
    const x = resolvePlatformPreviews(tags, base).find((preview) => preview.platform === 'twitter');
    expect(x?.cardType).toBe('summary');
    expect(x?.title).toBe('X title');
  });

  it.each([
    ['name first', `
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:title" content="Name title">
      <meta name="twitter:image" content="/name.png">
      <meta property="twitter:card" content="summary">
      <meta property="twitter:title" content="Property title">
      <meta property="twitter:image" content="/property.png">
    `],
    ['property first', `
      <meta property="twitter:card" content="summary">
      <meta property="twitter:title" content="Property title">
      <meta property="twitter:image" content="/property.png">
      <meta name="twitter:card" content="summary_large_image">
      <meta name="twitter:title" content="Name title">
      <meta name="twitter:image" content="/name.png">
    `],
  ])('uses the name value when both attributes are present (%s)', (_order, html) => {
    const tags = parseMetaTags(html, base);
    expect(tags.twitterCard).toBe('summary_large_image');
    expect(tags.twitterTitle).toBe('Name title');
    expect(tags.twitterImage).toBe('https://example.com/name.png');
  });

  it('fills only the tags that have no name version', () => {
    const tags = parseMetaTags(`
      <meta name="twitter:title" content="Name title">
      <meta property="twitter:title" content="Property title">
      <meta property="twitter:site" content="@acme">
    `, base);
    expect(tags.twitterTitle).toBe('Name title');
    expect(tags.twitterSite).toBe('@acme');
  });

  it.each(['', '   '])('treats a property tag with content %j as missing', (content) => {
    const tags = parseMetaTags(`<meta property="twitter:card" content="${content}">`, base);
    expect(tags.twitterCard).toBeUndefined();
    expect(analyzeMeta(tags).issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ tag: 'twitter:card', message: expect.stringContaining('Missing twitter:card') }),
    ]));
  });

  it('does not let an empty property tag clear a name value', () => {
    const tags = parseMetaTags(`
      <meta name="twitter:card" content="summary">
      <meta property="twitter:card" content="">
    `, base);
    expect(tags.twitterCard).toBe('summary');
  });
});

describe('canonical and favicon attribute order', () => {
  it.each(['alternate canonical', 'canonical alternate', 'ALTERNATE CANONICAL', ' alternate\tcanonical\n'])('detects the canonical token in rel=%j', (rel) => {
    const tags = parseMetaTags(`<link href="/preferred" rel="${rel}"><link rel="canonical" href="/later">`, 'https://example.com/page');
    expect(tags.canonical).toBe('https://example.com/preferred');
  });

  it('does not match canonical as part of another token', () => {
    expect(parseMetaTags('<link rel="not-canonical" href="/other">', 'https://example.com').canonical).toBeUndefined();
  });

  it.each(['alternate icon', 'icon alternate', 'ALTERNATE ICON', '  alternate\ticon\n ', 'shortcut  icon'])('detects the icon token in rel=%j', (rel) => {
    const tags = parseMetaTags(`<link rel="${rel}" href="/favicon.png">`, 'https://example.com/page');
    expect(tags.favicon).toBe('https://example.com/favicon.png');
  });

  it('keeps the first favicon when later links also contain an icon token', () => {
    const tags = parseMetaTags('<link rel="alternate icon" href="/first.png"><link rel="icon" href="/second.png">', 'https://example.com');
    expect(tags.favicon).toBe('https://example.com/first.png');
  });

  it.each(['alternate apple-touch-icon', 'iconic', 'mask-icon'])('does not match icon substrings in rel=%j', (rel) => {
    expect(parseMetaTags(`<link rel="${rel}" href="/other.png">`, 'https://example.com').favicon).toBeUndefined();
  });
  const html = (body: string) =>
    new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });

  const stubFetch = (body: string) => {
    vi.stubGlobal('fetch', vi.fn(async () => html(body)));
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('detects canonical with rel before href', async () => {
    stubFetch('<link rel="canonical" href="https://example.com/page">');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.canonical).toBe('https://example.com/page');
  });

  it('detects canonical with href before rel', async () => {
    stubFetch('<link href="https://example.com/page" rel="canonical">');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.canonical).toBe('https://example.com/page');
  });

  it('detects favicon with href before rel', async () => {
    stubFetch('<link href="/favicon.ico" rel="icon">');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.favicon).toBe('https://example.com/favicon.ico');
  });

  it('resolves a relative canonical against the page url', async () => {
    stubFetch('<link href="/about" rel="canonical">');
    const tags = await fetchMetaTags('https://example.com/docs/page');
    expect(tags.canonical).toBe('https://example.com/about');
  });

  it('still accepts rel="shortcut icon"', async () => {
    stubFetch('<link href="/fav.png" rel="shortcut icon">');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.favicon).toBe('https://example.com/fav.png');
  });

  it('does not treat apple-touch-icon as the favicon', async () => {
    stubFetch('<link href="/apple.png" rel="apple-touch-icon">');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.favicon).toBeUndefined();
  });

  it('matches an uppercase rel, like the old case-insensitive regexes', async () => {
    stubFetch('<link REL="Canonical" HREF="https://example.com/page">');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.canonical).toBe('https://example.com/page');
  });

  it('parses unquoted link attributes and boolean attributes', async () => {
    stubFetch('<link rel=icon crossorigin href=/favicon-32x32.png sizes=32x32>');
    const tags = await fetchMetaTags('https://example.com/page');
    expect(tags.favicon).toBe('https://example.com/favicon-32x32.png');
  });

  it('uses the final response URL for relative URLs after redirects', async () => {
    const response = new Response('<meta property="og:image" content="cover.png">', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    });
    Object.defineProperty(response, 'url', { value: 'https://example.com/posts/hello/' });
    vi.stubGlobal('fetch', vi.fn(async () => response));

    const tags = await fetchMetaTags('https://example.com/latest');
    expect(tags.ogImage).toBe('https://example.com/posts/hello/cover.png');
  });
});

describe('parseMetaTags – HTML comment stripping (issue #389)', () => {
  const base = 'https://example.com/page';

  it('ignores a commented-out <title> before the live title', () => {
    const html = `
      <!-- <title>Wrong Title</title> -->
      <title>Correct Title</title>
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Correct Title');
  });

  it('does not overwrite a live og:title with a commented-out one that follows it', () => {
    const html = `
      <meta property="og:title" content="Real OG Title">
      <!-- <meta property="og:title" content="Stale OG Title"> -->
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.ogTitle).toBe('Real OG Title');
  });

  it('does not overwrite live og:description with a later commented-out one', () => {
    const html = `
      <meta property="og:description" content="Live description">
      <!-- <meta property="og:description" content="Commented description"> -->
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.ogDescription).toBe('Live description');
  });

  it('does not overwrite live og:image with a later commented-out one', () => {
    const html = `
      <meta property="og:image" content="https://example.com/live.png">
      <!-- <meta property="og:image" content="https://example.com/stale.png"> -->
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.ogImage).toBe('https://example.com/live.png');
  });

  it('ignores a commented-out canonical link before the live one', () => {
    const html = `
      <!-- <link rel="canonical" href="https://example.com/old"> -->
      <link rel="canonical" href="https://example.com/correct">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.canonical).toBe('https://example.com/correct');
  });

  it('ignores a commented-out favicon link before the live one', () => {
    const html = `
      <!-- <link rel="icon" href="/wrong-favicon.ico"> -->
      <link rel="icon" href="/correct-favicon.ico">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.favicon).toBe('https://example.com/correct-favicon.ico');
  });

  it('still parses all normal active metadata when no comments are present', () => {
    const html = `
      <title>Page Title</title>
      <meta name="description" content="Page description">
      <meta property="og:title" content="OG Title">
      <meta property="og:description" content="OG Description">
      <meta property="og:image" content="https://example.com/image.png">
      <link rel="canonical" href="https://example.com/page">
      <link rel="icon" href="/favicon.ico">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Page Title');
    expect(tags.description).toBe('Page description');
    expect(tags.ogTitle).toBe('OG Title');
    expect(tags.ogDescription).toBe('OG Description');
    expect(tags.ogImage).toBe('https://example.com/image.png');
    expect(tags.canonical).toBe('https://example.com/page');
    expect(tags.favicon).toBe('https://example.com/favicon.ico');
  });

  it('handles multi-line HTML comments correctly', () => {
    const html = `
      <!--
        <title>Multi-line
        commented title</title>
        <meta property="og:title" content="Commented OG">
      -->
      <title>Active Title</title>
      <meta property="og:title" content="Active OG">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Active Title');
    expect(tags.ogTitle).toBe('Active OG');
  });
});

describe('parseMetaTags – script element stripping (issue #394)', () => {
  const base = 'https://example.com/page';

  it('ignores fake <title>, <meta>, and <link rel="canonical"> inside scripts before real tags', () => {
    const html = `
      <script>
        const fakeTitle = '<title>Script Title</title>';
        const fakeDesc = '<meta name="description" content="Script Description">';
        const fakeOgTitle = '<meta property="og:title" content="Script OG Title">';
        const fakeCanonical = '<link rel="canonical" href="https://example.com/fake">';
      </script>
      <title>Real Title</title>
      <meta name="description" content="Real Description">
      <meta property="og:title" content="Real OG Title">
      <link rel="canonical" href="https://example.com/real">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Real Title');
    expect(tags.description).toBe('Real Description');
    expect(tags.ogTitle).toBe('Real OG Title');
    expect(tags.canonical).toBe('https://example.com/real');
  });

  it('does not allow fake metadata inside scripts after real tags to overwrite real metadata', () => {
    const html = `
      <title>Real Title</title>
      <meta property="og:title" content="Real OG Title">
      <meta property="og:description" content="Real OG Description">
      <meta property="og:image" content="https://example.com/real.png">
      <meta name="twitter:card" content="summary_large_image">
      <link rel="canonical" href="https://example.com/real">
      <script>
        const fake = \`
          <title>Fake After Title</title>
          <meta property="og:title" content="Fake After OG Title">
          <meta property="og:description" content="Fake After OG Description">
          <meta property="og:image" content="https://example.com/fake.png">
          <meta name="twitter:card" content="summary">
          <link rel="canonical" href="https://example.com/fake">
        \`;
      </script>
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Real Title');
    expect(tags.ogTitle).toBe('Real OG Title');
    expect(tags.ogDescription).toBe('Real OG Description');
    expect(tags.ogImage).toBe('https://example.com/real.png');
    expect(tags.twitterCard).toBe('summary_large_image');
    expect(tags.canonical).toBe('https://example.com/real');
  });

  it('extracts nothing when metadata tags only appear inside scripts', () => {
    const html = `
      <script>
        const s = '<title>Fake</title><meta property="og:title" content="Fake"><link rel="canonical" href="/fake">';
      </script>
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBeUndefined();
    expect(tags.ogTitle).toBeUndefined();
    expect(tags.canonical).toBeUndefined();
  });

  it('handles multiple scripts, scripts with attributes, mixed-case tags, and application/ld+json', () => {
    const html = `
      <script type="text/javascript" data-custom="123">
        var title = "<title>Script 1 Title</title>";
      </script>
      <title>Real Page Title</title>
      <SCRIPT async defer src="/app.js">
        var og = "<meta property=\\"og:title\\" content=\\"Script 2 OG\\">";
      </SCRIPT>
      <meta property="og:title" content="Real Page OG">
      <sCrIpT id="json-ld" type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          "description": "<meta name=\\"description\\" content=\\"JSON-LD Desc\\">",
          "url": "<link rel=\\"canonical\\" href=\\"/json-ld-url\\">"
        }
      </sCrIpT>
      <meta name="description" content="Real Page Description">
      <link rel="canonical" href="/real-url">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Real Page Title');
    expect(tags.ogTitle).toBe('Real Page OG');
    expect(tags.description).toBe('Real Page Description');
    expect(tags.canonical).toBe('https://example.com/real-url');
  });

  it('handles multiline script elements with arbitrary attributes', () => {
    const html = `
      <script
        type="module"
        crossorigin="anonymous"
      >
        // Multiline script body
        const template = \`
          <title>Fake Multiline Title</title>
          <meta property="og:title" content="Fake Multiline OG">
          <meta name="twitter:title" content="Fake Multiline Twitter">
          <link rel="canonical" href="https://example.com/fake-multiline">
        \`;
      </script>
      <title>Actual Title</title>
      <meta property="og:title" content="Actual OG">
      <meta name="twitter:title" content="Actual Twitter">
      <link rel="canonical" href="https://example.com/actual">
    `;
    const tags = parseMetaTags(html, base);
    expect(tags.title).toBe('Actual Title');
    expect(tags.ogTitle).toBe('Actual OG');
    expect(tags.twitterTitle).toBe('Actual Twitter');
    expect(tags.canonical).toBe('https://example.com/actual');
  });

  it('preserves existing parsing behavior and precedence for tags outside scripts', () => {
    const html = `
      <script>var a = "<title>Script Title</title>";</script>
      <title>First Real Title</title>
      <script>var b = "<title>Script Title 2</title>";</script>
      <title>Second Real Title</title>
      <script>var c = "<meta property='og:title' content='Script OG 1'>";</script>
      <meta property="og:title" content="First OG Title">
      <script>var d = "<meta property='og:title' content='Script OG 2'>";</script>
      <meta property="og:title" content="Second OG Title">
      <script>var e = "<link rel='canonical' href='/script-canon-1'>";</script>
      <link rel="canonical" href="/first-real-canon">
      <script>var f = "<link rel='canonical' href='/script-canon-2'>";</script>
      <link rel="canonical" href="/second-real-canon">
    `;
    const tags = parseMetaTags(html, base);
    // First title wins outside scripts
    expect(tags.title).toBe('First Real Title');
    // Later meta tags overwrite earlier ones outside scripts
    expect(tags.ogTitle).toBe('Second OG Title');
    // First canonical wins outside scripts
    expect(tags.canonical).toBe('https://example.com/first-real-canon');
  });
});

describe('parseMetaTags – og:image:url fallback (issue #455)', () => {
  const base = 'https://example.com/page';

  it('uses og:image:url with its dimensions when the page has no og:image', () => {
    const tags = parseMetaTags(`
      <title>Everything else is set</title>
      <meta name="description" content="A useful description.">
      <meta property="og:title" content="OG title">
      <meta property="og:description" content="OG description">
      <meta property="og:image:url" content="/card.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
    `, base);

    expect(tags.ogImage).toBe('https://example.com/card.png');
    expect(tags.ogImageWidth).toBe('1200');
    expect(tags.ogImageHeight).toBe('630');
    expect(analyzeMeta(tags).issues).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ tag: 'og:image' }),
      expect.objectContaining({ tag: 'twitter:image' }),
    ]));
  });

  it.each([
    ['url first', `
      <meta property="og:image:url" content="/url.png">
      <meta property="og:image" content="/real.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
    `],
    ['image first', `
      <meta property="og:image" content="/real.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
      <meta property="og:image:url" content="/url.png">
    `],
    ['url between the image and its dimensions', `
      <meta property="og:image" content="/real.png">
      <meta property="og:image:url" content="/url.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
    `],
  ])('prefers og:image over og:image:url (%s)', (_order, html) => {
    const tags = parseMetaTags(html, base);
    expect(tags.ogImage).toBe('https://example.com/real.png');
    expect(tags.ogImageWidth).toBe('1200');
    expect(tags.ogImageHeight).toBe('630');
  });

  it.each([
    ['empty image first', `
      <meta property="og:image" content="">
      <meta property="og:image:url" content="/card.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
    `],
    ['empty image after the url', `
      <meta property="og:image:url" content="/card.png">
      <meta property="og:image" content="">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
    `],
  ])('uses og:image:url next to an empty og:image (%s)', (_order, html) => {
    const tags = parseMetaTags(html, base);
    expect(tags.ogImage).toBe('https://example.com/card.png');
    expect(tags.ogImageWidth).toBe('1200');
    expect(tags.ogImageHeight).toBe('630');
  });

  it('keeps the first og:image:url with only its own dimensions', () => {
    const tags = parseMetaTags(`
      <meta property="og:image:url" content="/first.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
      <meta property="og:image:url" content="/second.png">
      <meta property="og:image:width" content="400">
      <meta property="og:image:height" content="300">
    `, base);
    expect(tags.ogImage).toBe('https://example.com/first.png');
    expect(tags.ogImageWidth).toBe('1200');
    expect(tags.ogImageHeight).toBe('630');
  });

  it('skips an empty og:image:url for the first one with content', () => {
    const tags = parseMetaTags(`
      <meta property="og:image:url" content="">
      <meta property="og:image:url" content="/card.png">
      <meta property="og:image:width" content="1200">
      <meta property="og:image:height" content="630">
    `, base);
    expect(tags.ogImage).toBe('https://example.com/card.png');
    expect(tags.ogImageWidth).toBe('1200');
    expect(tags.ogImageHeight).toBe('630');
  });
});
