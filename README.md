# Justin Stutler's Portfolio

A portfolio site you can read like a wiki, or just ask. The chat at the bottom answers questions about my work using the same pages you see.

**Live site:** [justinstutlerai.netlify.app](https://justinstutlerai.netlify.app/)

![Home page](docs/home.png)

---

## How it works

You type a question, and your browser sends it to a locally hosted server that takes it through a few steps:

| Step | What happens |
|---|---|
| Preset query? | If it closely matches a question I've already answered, in wording or meaning, you get the answer I wrote. |
| Is it on topic? | The AI decides if the question is about me or this site. If not, you get a short set reply and it stops there. |
| Hybrid search | The server compares keywords and meaning to pick the best sections of my pages, up to eight. |
| Write the answer | The AI writes a reply from those sections and a short list of key facts. You see it as it's written. If the sections don't cover it, it's told to say so and share my email. |

The chat also shows each step as it runs, with how long it took and the total time. When the AI writes the answer, it shows the time to first token too.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/how-it-works-light.svg">
  <img alt="How a question is answered" src="docs/how-it-works-dark.svg">
</picture>

> The website is hosted separately from the chat server. If the server can't be reached, the chat says so and the rest of the site still works.

See it move: [interactive diagram on the About page](https://justinstutlerai.netlify.app/#/wiki/about-this-website)

---

## What it runs on

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/runs-on-light.svg">
  <img alt="What it runs on" src="docs/runs-on-dark.svg">
</picture>

---

## Testing

- A 30-question answer check with known answers
- Automated tests for the server and the site

---

## Tech

Python · Flask · Ollama · Qwen 2.5 7B · nomic-embed-text · JavaScript · HTML · CSS · Netlify · Tailscale

---

<sub>Designed by me, built by AI.</sub>
