---
id: design-choices
title: Why It Works This Way
type: wiki
parent: about-this-website
related: [query-flow, tech-stack]
summary: Why the assistant searches page sections by keywords and meaning instead of letting the model pick pages, why common questions get prepared answers, what went wrong in early versions, and why it is self-hosted.
tags: [design, rag, retrieval, hybrid-search, prepared-answers, streaming, llm-wiki, context-rot, self-hosted]
last_updated: 2026-12-10
---
# Why It Works This Way

- From picking pages to searching: The first version let the model read a map of the wiki and choose pages, like a person using a table of contents. It worked, but it cost an extra model call and sent whole pages. Now the server searches page sections by words and by meaning, which takes a few hundredths of a second, and the model reads only the sections that match.
- Both kinds of search: Word matching finds exact names and numbers, like "RMSLE" or "Connect 4". Meaning matching finds sections that use different words for the same idea. Combining the two rankings works better than either one alone.
- Ready answers: The most common questions have answers I wrote and checked myself. They come back instantly and are always right. A question only gets one when it clearly asks the same thing, since a near miss would answer the wrong question.
- Plain text, streamed: The model used to reply in a fixed data format, which made it write about half as fast. Now it writes plain text, and you see each word as it is written.
- Measured, not guessed: A fixed set of 30 questions, each with facts the answer must and must not contain, is run before and after each change, recording accuracy and time.
- Small pages: Early versions sometimes opened the wrong file, and lost track of the task in long chats. Clear names and short, focused pages fixed both.
- One source: The wiki you read and the pages the assistant reads are the same files, so a correction in one place fixes both.
- Self-hosted locally: The models and the server all run on my own PC, so I control the whole system, from the prompt to the hardware.

Andrej Karpathy later described a similar idea as an [LLM wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f).
