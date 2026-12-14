// @ts-check
import { defineConfig } from 'astro/config';
import { copyFile } from 'node:fs/promises';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import { remarkHeadingId } from 'remark-custom-heading-id';
import rehypeKatex from 'rehype-katex';
import { mathMacros } from './src/lib/math-macros.mjs';

export default defineConfig({
  site: 'https://kronosdp.github.io',
  integrations: [
    sitemap({
      // Teaching URLs keep their Jekyll date prefix, which is the publish
      // date: expose it as <lastmod> so crawlers can tell new notes from old.
      serialize(item) {
        const date = item.url.match(/\/teaching\/(\d{4}-\d{2}-\d{2})-/)?.[1];
        return date ? { ...item, lastmod: new Date(`${date}T00:00:00+07:00`).toISOString() } : item;
      },
    }),
    {
      name: 'legacy-sitemap',
      hooks: {
        'astro:build:done': ({ dir }) =>
          copyFile(new URL('sitemap-index.xml', dir), new URL('sitemap.xml', dir)),
      },
    },
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkHeadingId],
      rehypePlugins: [[rehypeKatex, { macros: mathMacros }]],
    }),
  },
  redirects: {
    // Ports Jekyll's redirect-from stubs. The demo/filler pages they used to
    // point at (markdown.md's Plotly demo, non-menu-page.md) were pruned as
    // dead weight during the Astro migration, so those now fall back to home
    // rather than a page that no longer exists.
    '/about': '/',
    '/about.html': '/',
    '/resume': '/cv/',
    '/resume-json': '/cv/',
    '/cv-json': '/cv/',
    '/md': '/',
    '/markdown.html': '/',
    '/nmp': '/',
    '/nmp.html': '/',
    '/portfolio': '/projects/',
  },
});
