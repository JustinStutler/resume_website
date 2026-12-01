---
id: about-this-website
title: How This Portfolio Website Works
type: wiki
parent: justin-stutler
related: [site-pages, query-flow, tech-stack]
summary: How this portfolio works, a markdown wiki that the browser renders and an AI assistant answers from, plus what it runs on.
tags: [portfolio, website, llm-wiki, markdown, openrouter, architecture, rag]
sources: [sop]
last_updated: 2026-11-30
---
# How This Portfolio Website Works

This site is a small wiki about me with an AI assistant docked at the bottom. Both read from the same
markdown files: the pages you browse are those files rendered in your browser, and the assistant answers
from them too, plus a few private documents like my resume. The idea follows Andrej Karpathy's
[LLM wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f): keep knowledge as plain,
linked pages and let the model pick the pages it needs.

Below: how the pages load, what happens when you ask the assistant a question, and what it all runs on.
