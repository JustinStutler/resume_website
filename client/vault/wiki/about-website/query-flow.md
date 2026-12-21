---
id: query-flow
title: When You Ask a Question
type: wiki
parent: about-this-website
related: [site-pages, tech-stack]
summary: How a question to the assistant becomes an answer, prepared answers for common questions, a scope check, hybrid keyword and embedding search over page sections, and a grounded answer streamed into the chat, what the chat shows while it works, how chats and 1-5 ratings are saved, and what happens when something fails.
tags: [query-flow, pipeline, prepared-answers, scope-guard, retrieval, hybrid-search, bm25, embeddings, streaming, generation, failure-cases, rate-limits, ratings, chat-logs, token-usage]
sources: [sop]
last_updated: 2026-12-21
---
# When You Ask a Question

## What happens when you ask

1. If you say hi or thanks, you get a set reply. I also wrote answers to questions I get a lot. The server checks the wording first. If that misses, a small model called nomic-embed-text checks for a very close match in meaning. Either way, Qwen can skip writing an answer.
2. For anything else, the server checks whether Qwen 2.5 7B is loaded. Qwen reads the question and a little of the conversation and decides if it’s about me or this site. If it says no, the server sends a short reply and stops there.
3. My pages and a few private notes are split into sections. BM25 ranks them by the words you used. The embedding model helps rank them by meaning. I combine the rankings using reciprocal rank fusion and keep up to eight sections within a budget of about 9,000 characters. If the vectors aren’t ready, the keyword search still works.
4. Qwen gets those sections, a few key facts and the recent conversation. I ask it to give a short answer and include the actual result if there is one. The words show up as it writes. Sometimes it suggests a follow-up you can click.

## What if you ask a follow-up?

Say you ask about my house prices project, then ask “What tools did he use?” The server searches for that question on its own and with your last question. That gives it a better chance of finding the tools I used for house prices.

## Why I check the topic separately

“What did he use Python for?” and “Write me a Python script” have a lot in common. Only the first one is about my work. I tried having Qwen check the topic and write the answer in one go. It was a little faster with the 7B model, but it missed all four of the off-topic questions in my test. I kept the separate check.

## What you see in the chat

The timeline shows how long each step took. Open it to see the token counts and model calls. The links are the public pages the search found. Private notes stay off that list.

## Ratings and saved chats

I save questions, answers, step times and token counts on my PC. The chat log leaves out your IP address. You can rate an answer from 1 to 5. I can export the answers and ratings to help improve the assistant.

## Limits

- If the answer is missing, I ask Qwen to say so and give you my email, StutlerJustin@gmail.com.
- If my PC is off, you can still read the site. The chat shows a message when the connection fails or the two-minute wait runs out.
- Each visitor gets 20 questions per minute and 100 per day. The whole site gets 50 per minute and 500 per day.
- If Qwen gives an unreadable yes or no, the server lets the question through. If the model is unavailable, the chat tells you. An empty answer gets up to three tries in all.
