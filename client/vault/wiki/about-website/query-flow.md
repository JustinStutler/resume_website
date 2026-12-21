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

## In short

1. Ready answer: the server checks the question against a short list of common questions I answered and checked myself, matching the wording or, when it is very close, the meaning. A match is sent back right away, without the AI writing a new answer.
2. Scope check: a model call decides whether the question is about me or this site. If it isn't, the server sends a set reply and stops.
3. Search: every page is split into sections. The server ranks them two ways, by matching words (BM25) and by meaning (embeddings from a small model, nomic-embed-text), and combines the two rankings. The best sections, up to eight, are kept. A follow-up question is searched together with the question before it, so it stays on the same subject. This takes a few hundredths of a second.
4. Write the answer: the model gets those sections, the conversation so far and a short list of key facts, and is told to answer only from them. The answer appears in the chat as it is written. Answers are kept short, and the chat often offers one likely next question as a button that asks it.

Simple greetings and thanks get a set reply without using the model.

## Watching it work

The server sends each step to the chat as it happens, so a small timeline shows which step is running and how long each one took, and the light bulb in the chat bar charges while it works. When the answer arrives, the timeline takes the color of the path the question took (the same colors as the diagram on How This Website Works), then folds into one line with the total time, tokens and model calls. It opens to show each step's time, its share of the total and its tokens, then the time to first token and the total time.

## Ratings and saved chats

Every question and answer is saved on the chat server, along with its step times and token counts. No IP address is stored. Visitors can rate each answer from 1 to 5. A small script turns the saved chats and ratings into a training file, so the best-rated answers can be used to improve future models. The chat tells visitors that chats are saved.

## Limits

- No answer in the pages: The assistant is told to say so and share my email, StutlerJustin@gmail.com.
- Cannot contact server: The chat displays a notice with my email address. The rest of the site still works.
- Slow answers: Most answers start appearing in about a second and finish within a few. The chat gives up after two minutes.
- Too many questions: Each visitor gets 20 per minute and 100 per day, and the whole site 50 per minute and 500 per day.
- Errors: If the scope check fails, the question is let through. If the model returns nothing, the server tries up to three times.
