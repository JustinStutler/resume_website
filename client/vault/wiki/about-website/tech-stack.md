---
id: tech-stack
title: Tech Stack
type: wiki
parent: about-this-website
related: [site-pages, query-flow]
summary: What this site runs on, a vanilla JavaScript frontend on Netlify, a Flask backend and an open-weight model served from my own PC, and a markdown knowledge base.
tags: [tech-stack, flask, waitress, ollama, self-hosted, tailscale, markdown, javascript, netlify, github]
sources: [sop]
last_updated: 2026-12-02
---
# Tech Stack

- Frontend: Plain HTML, CSS and JavaScript modules with no framework or build step, hosted on Netlify
- Markdown: Rendered in the browser with marked
- Backend: Python Flask served by Waitress on my own PC, with Flask-Limiter, published to the internet through Tailscale Funnel
- AI model: Qwen 2.5 14B served by Ollama on the same PC (RTX 3080 Ti), reachable only from the backend, called through the OpenAI Python SDK
- Knowledge base: Markdown files with YAML frontmatter, organized like an Obsidian vault
- Testing: Node's built-in test runner for the site, plus a Python check of the knowledge base
- Version control: Git and GitHub
