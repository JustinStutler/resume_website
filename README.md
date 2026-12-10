# Justin's Portfolio AI Assistant

[![Generic badge](https://img.shields.io/badge/LLM-Self%20hosted%20Ollama-blue.svg)](https://ollama.com/)
[![Generic badge](https://img.shields.io/badge/Interface-Wiki%20%2B%20AI%20Chat-green.svg)](https://shields.io/)
[![Generic badge](https://img.shields.io/badge/Purpose-Resume/Portfolio-orange.svg)](https://shields.io/)

## About

This is my twist on a portfolio website. It combines a structured, Wikipedia style interface with an integrated AI chatbot. The site started life as a typical full screen LLM chat UI, and it has since been rebuilt into a "Wiki + LLM" experience. You can browse detailed markdown articles about my background, projects, and coursework, and at the bottom of the screen a docked AI assistant answers questions by pulling from that same wiki content.

## Purpose

I wanted a portfolio that was more engaging than my previous one, and I also wanted hands on practice integrating AI into a real web application. The Wiki + LLM interface lets visitors explore the information manually or just ask the assistant, so they get the best of both approaches.

**Live Demo:** https://justinstutlerai.netlify.app/

## Preview

![Portfolio AI Assistant](docs/preview.png)

## How It Works

The site is a wiki of pages about my education, projects, and work. The chat at the bottom answers questions using those same pages.

When you ask a question:

1. Common questions get a prepared, hand-checked answer right away.
2. A model call checks that the question is about Justin. If not, it declines.
3. Hybrid search (BM25 keywords plus nomic-embed-text embeddings) finds the page sections that fit the question.
4. The model answers using only those sections, streamed into the chat as it writes.

## Hosting

- The website is hosted on Netlify.
- The chat runs on my own PC with Ollama and Flask, shared online through Tailscale Funnel.
- If my PC is off, the site still works and the chat says it's unavailable.
- Only the chat is reachable from the internet, and it has rate limits.

## Running the Chat

```
local_llm\start.ps1
local_llm\stop.ps1
```

## Tech Stack

Python, Flask, Ollama, JavaScript, HTML, CSS, Netlify, Tailscale, Git

## Built With

Claude, Ollama, my own brain, patience, curiosity, and iteration
