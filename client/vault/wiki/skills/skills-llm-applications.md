---
id: skills-llm-applications
title: LLM Application Skills
type: wiki
parent: skills
related: [about-this-website, query-flow, design-choices]
summary: My LLM application skills, shown by this website's AI assistant: retrieval (RAG) with hybrid keyword and embedding search, prepared answers, prompt design, grounded and streamed answers, and self-hosting models with Ollama.
tags: [llm, rag, retrieval, hybrid-search, embeddings, bm25, ollama, prompt-design, streaming, self-hosted]
sources: [resume]
last_updated: 2026-12-10
---
# LLM Applications

All of these come from this website's AI assistant.

- Retrieval (RAG): The assistant searches my pages before it answers and writes only from the sections it finds
- Hybrid search: Keyword matching (BM25) and meaning matching (embeddings from nomic-embed-text) combined into one ranking
- Prepared answers: Common questions get an answer I wrote and checked, with no model call
- Prompt design: Separate prompts for checking that a question is on topic and for writing the answer
- Grounded answers: Replies come from the sections it found plus a short list of key facts, and off-topic questions get a set reply
- Streaming: The answer appears as it is written, and each step shows its time and token count
- Serving: Ollama, self-hosted locally behind a Flask API
