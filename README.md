# Justin Stutler's Portfolio

A portfolio site you can read like a wiki, or just ask. The chat at the bottom answers questions about my work using the same pages you see.

**Live site:** [justinstutlerai.netlify.app](https://justinstutlerai.netlify.app/)

![Home page](docs/home.png)

---

## How it works

You type a question, and it goes through a few quick checks:

| Step | What happens |
|---|---|
| Preset query? | Common questions get an answer I wrote ahead of time. |
| On topic? | Questions that aren't about me get a polite no. |
| Search | It finds the parts of my pages that match the question. |
| Answer | The AI writes an answer from only those parts. If it can't find one, it says so. |

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/how-it-works-light.svg">
  <img alt="How a question is answered" src="docs/how-it-works-dark.svg">
</picture>

> The AI runs on my own PC. If the PC is off, the site still works and the chat says it's offline.

---

## What it runs on

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/runs-on-light.svg">
  <img alt="What it runs on" src="docs/runs-on-dark.svg">
</picture>

---

## Testing

- 30 sample questions with known answers, checked after every change
- Automated tests for the server and the site

---

## Tech

Python · Flask · Ollama · JavaScript · HTML · CSS · Netlify · Tailscale

---

<sub>Designed by me, built by AI. I planned and designed everything here, and used Claude, Codex and Gemini to help build it.</sub>
