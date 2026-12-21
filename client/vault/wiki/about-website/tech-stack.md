---
id: tech-stack
title: Tech Stack
type: wiki
parent: about-this-website
related: [site-pages, query-flow]
summary: What this site runs on, a vanilla JavaScript frontend on Netlify, a Flask backend with hybrid search and open-weight models served from my own PC, and a markdown knowledge base.
tags: [tech-stack, flask, waitress, ollama, nomic-embed-text, bm25, self-hosted, tailscale, markdown, javascript, netlify, github]
sources: [sop]
last_updated: 2026-12-21
---
# Tech Stack

- Frontend: Plain HTML, CSS and JavaScript modules with no framework or build step, hosted on Netlify
- Markdown: Rendered in the browser with marked
- Backend: A small REST API in Python Flask, served by Waitress on my own PC, with Flask-Limiter, published to the internet through Tailscale Funnel
- AI model: Qwen 2.5 7B served by Ollama on the same PC (RTX 3080 Ti), reachable only from the backend, called through the OpenAI Python SDK, with answers streamed to the browser
- Search: BM25 keyword ranking written in Python, plus embeddings from nomic-embed-text (run by Ollama on the CPU), combined with reciprocal rank fusion
- Knowledge base: Markdown files with YAML frontmatter, organized like an Obsidian vault
- Testing: Node's built-in test runner for the site, pytest for the server and the knowledge base, a 30-question answer check and a separate 16-question model comparison
- Version control: Git and GitHub
