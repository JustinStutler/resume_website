---
id: about-this-website
title: How This Portfolio Website Works
type: wiki
parent: justin-stutler
related: [query-flow, site-pages, tech-stack]
summary: How this portfolio works, markdown pages that the browser renders and that an AI assistant searches with hybrid vector and keyword search, plus what it runs on.
tags: [portfolio, website, markdown, ollama, architecture, rag, hybrid-search, vector-search]
sources: [sop]
last_updated: 2026-12-17
---
# How This Portfolio Website Works

This site is a small wiki about me with an AI assistant at the bottom of every page. I built both. The
assistant runs on a locally hosted server. It finds the sections of these pages (plus a few private notes) that fit a question
with hybrid search, matching by meaning with vectors and by keywords, and answers from those sections.
