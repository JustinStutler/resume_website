---
id: tech-stack
title: Tech Stack
type: wiki
parent: about-this-website
related: [site-pages, query-flow]
summary: What this site runs on, a vanilla JavaScript frontend on Netlify, a Flask backend on Render, OpenRouter free models, and a markdown knowledge base.
tags: [tech-stack, flask, render, openrouter, markdown, javascript, netlify, github]
sources: [sop]
last_updated: 2026-11-30
---
# Tech Stack

- Frontend: Plain HTML, CSS and JavaScript modules with no framework or build step, hosted on Netlify
- Markdown: Rendered in the browser with marked
- Backend: Python Flask served by Gunicorn on Render, with Flask-CORS and Flask-Limiter
- AI models: OpenRouter's free model router, called through the OpenAI Python SDK
- Knowledge base: Markdown files with YAML frontmatter, organized like an Obsidian vault
- Testing: Node's built-in test runner for the site, plus a Python check of the knowledge base
- Version control: Git and GitHub
