---
id: site-pages
title: How the Pages Load
type: wiki
parent: about-this-website
related: [query-flow, design-choices, tech-stack]
summary: How the wiki pages work, markdown files with frontmatter, a generated index, hash routing, in-browser rendering and search, and selectable design modules.
tags: [wiki, markdown, frontmatter, routing, search, rendering, modules]
last_updated: 2026-11-30
---
# How the Pages Load

1. Every page is a markdown file with a short header (frontmatter) listing its id, title, parent page, related pages, summary and tags.
2. A Python script reads those headers and writes one index file, `wiki-index.json`, that maps every page and how they link together.
3. Your browser loads that index first. Addresses look like `#/wiki/page-id`, so back, forward and shared links work like normal pages.
4. When you open a page, its markdown is fetched and turned into HTML in the browser. Home, Academics, Projects and the section pages use custom layouts built from the same files plus small data files.
5. Search runs entirely in your browser over page titles, summaries and tags.
6. Design changes ship as versioned modules that can be switched on or off, so a new layout can be previewed before it becomes the default.

The site also asks AI crawlers not to scrape it, through `robots.txt` and `noai` headers.
