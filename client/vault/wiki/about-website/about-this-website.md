---
id: about-this-website
title: How This Portfolio Website Works
type: wiki
parent: justin-stutler
related: [query-flow, site-pages, tech-stack]
summary: How this portfolio works, markdown pages that the browser renders and that an AI assistant searches with hybrid vector and keyword search, plus what it runs on.
tags: [portfolio, website, markdown, ollama, architecture, rag, hybrid-search, vector-search]
sources: [sop]
last_updated: 2026-12-21
---
# How This Portfolio Website Works

I built the chat at the bottom of this site so you can ask about my work without having to go through every page. The site is on Netlify. The assistant runs on my PC.

I wrote answers to some of the questions I get a lot. For anything else, Qwen 2.5 7B checks if it’s about me or the site. The server searches my pages and a few private notes by keywords and meaning. Qwen then writes a short answer from the sections it found and a few facts I always give it.

I used to give the model a list of pages and have it pick which ones to read. Now the server finds the sections for it. I kept the pages so you can read them too.
