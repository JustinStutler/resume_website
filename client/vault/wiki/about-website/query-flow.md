---
id: query-flow
title: Query Flow
type: wiki
parent: about-this-website
related: [site-pages, tech-stack]
summary: How a question to the assistant becomes an answer, a scope check, page selection from a map of the knowledge base, related-page expansion, and a grounded answer, plus what happens when something fails.
tags: [query-flow, pipeline, scope-guard, retrieval, generation, failure-cases, rate-limits]
sources: [sop]
last_updated: 2026-11-30
---
# Query Flow

## Asking a question

1. You type into the chat bar. Your browser sends the question, along with the conversation so far, to a Flask server on Render.
2. Scope check: a model call decides whether the question is about me or this site. If it isn't, the server sends back a fixed reply and stops there.
3. Picking pages: the model gets a tree map of the knowledge base, with each page's id, summary and tags, and picks the one to three most specific pages. Simple greetings skip this step.
4. The server keeps only picks that are real pages, then adds the pages they link to as related, up to six pages in total.
5. The model writes the answer from those pages only, following set rules: talk about me in the third person, plain conversational prose, links included, and a follow-up question at the end.

The knowledge base is the public wiki you are reading plus a private folder of source documents (resume, statement of purpose, course notes) that is never sent to the browser.

## When something goes wrong

- Off-topic questions: The assistant replies "I'm only able to answer questions about Justin Stutler: his background, education, skills, projects, and experience. Is there something about Justin I can help you with?"
- Nothing in the pages: The assistant is told to say it doesn't have that information and to share my email, StutlerJustin@gmail.com.
- Scope check errors: The question is let through rather than blocked.
- Empty model replies: The server retries up to three times, then asks you to try again in a moment.
- AI provider unavailable: If the model service rejects the request outright (for example, its daily free quota is used up), the server stops at once instead of retrying and the chat says the assistant is temporarily unavailable.
- Server unreachable or too slow: The chat says it couldn't reach the assistant, or gives up after two minutes, and suggests trying again.
- Too many questions: Each visitor gets 20 per minute and 100 per day, and the whole site 50 per minute and 500 per day.
- First question of the day: The free server sleeps when idle, so the first answer can take about a minute; the chat shows a warm-up note while it wakes.
