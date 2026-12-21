# Prepared answers

Answers to the questions visitors ask most, written from the wiki and checked
by hand. A question that matches one of these (word for word, one of its
`also:` wordings, or closely in meaning) gets this answer at once, without asking
Qwen to write it. Keep every fact in step with the wiki pages listed under `pages:`.

Format: each answer starts with `## ` and the question. Then optional lines
`also:` (other wordings, separated by `|`), `next:` (the follow-up button) and
`pages:` (wiki page ids the answer was written from), a blank line, and the answer
in the same markdown the model writes: one or two sentences, then up to three
`### ` sections of `- ` points.

## What has Justin built with LLMs?
also: What has he built with LLMs? | What LLM projects has Justin built? | Has Justin built anything with large language models?
next: How does the assistant on this website work?
pages: skills-llm-applications, about-this-website, query-flow

Justin built the AI assistant on this website. It answers questions about him from his own pages, and it runs on a locally hosted server.

### What it does
- Gives a set reply to greetings and common questions
- Checks other questions are about Justin or his site, then searches by **keywords and meaning**
- Shows each step live, with its time and token count

### Tools
- Python, Flask, Ollama, **Qwen 2.5 7B**

## How does the assistant on this website work?
also: How does this website work? | How was this site built? | What powers this site? | How does this chat work?
next: Is he a good fit for an AI Engineer role?
pages: about-this-website, query-flow, tech-stack

The assistant answers from Justin's own pages, and it runs on a locally hosted server.

### The steps
- Common questions, like this one, get a **prepared answer** right away
- After greetings and prepared answers, Qwen checks whether the question is about Justin or this site
- The server searches by keywords and meaning. Qwen writes a short answer from the best sections and a few key facts

### Tools
- Python, Flask, Ollama, **Qwen 2.5 7B**, Tailscale Funnel, Netlify

## What AI model does this website's assistant use?
also: What model does the assistant use? | Which LLM powers this chat? | What model runs this chat? | What LLM does this site use?
next: How does the assistant on this website work?
pages: tech-stack, query-flow

The assistant uses **Qwen 2.5 7B**, an open-weight model, running on a locally hosted server with Ollama.

### Two models
- **Qwen 2.5 7B** checks the topic and writes short answers when there’s no set reply
- **nomic-embed-text**, a small embedding model, helps search his pages by meaning

## Tell me about his Connect 4 project
also: Tell me about the Connect 4 project | What is the Connect 4 project? | Tell me about his reinforcement learning project
next: Where can I see his code?
pages: transformer-rl-agent

Justin trained nine Connect 4 agents with reinforcement learning and compared them, plus a random player, in a round-robin tournament.

### What he built
- Eight **DQN** agents: MLP and Transformer networks, each plain or with one of three training techniques
- A **Decision Transformer** that learned from the best DQN agent's games

### Results
- The **Transformer DQN with prioritized replay** won at **1282.2** Elo
- The plain MLP placed second with about **132K** parameters, three times smaller
- Reward shaping and history stacking hurt both network types

### Tools
- Python, PyTorch, PettingZoo

## Which Connect 4 agent won?
also: Which Connect 4 agent won the tournament? | What was the best Connect 4 agent?
next: Tell me about his Connect 4 project
pages: transformer-rl-agent

The **Transformer DQN with prioritized experience replay** won Justin's Connect 4 tournament at **1282.2** Elo, 201 Elo above the plain Transformer DQN.

## Is he a good fit for an AI Engineer role?
also: Is Justin a good fit for an AI Engineer role? | Would Justin be a good AI Engineer? | Why should we hire Justin?
next: What has Justin built with LLMs?
pages: career-direction, transformer-rl-agent, deep-learning-capstone, skills-llm-applications, magmutual-insurance

Justin's projects line up with an AI Engineer role. The main gap is that his AI work so far comes from graduate projects and this site's assistant, not a professional AI job.

### What lines up
- **LLM applications:** built and self-hosts the assistant on this site
- **Reinforcement learning:** trained and compared nine Connect 4 agents
- **Computer vision:** compared CNNs, ResNets and **CLIP** for music genre from album art
- **Software:** Python and Go backend work at **MagMutual Insurance** in 2020

### Less experience
- No professional AI role yet

## What is his work experience?
also: What is Justin's work experience? | Where has he worked? | What jobs has he had?
next: Is he a good fit for an AI Engineer role?
pages: magmutual-insurance, piehole

Justin has worked as a software developer and, before that, as an operations manager.

### MagMutual Insurance
- **Software developer**, May to December 2020
- Built Python and Go backend services on a team of four engineers
- Started as an intern and stayed on as a contractor

### PieHole
- **Operations manager**, May 2016 to July 2018
- Ran daily operations and inventory, and oversaw a team, at a high-volume food business

## What is his education?
also: What is Justin's education? | Where did he go to school? | What degrees does he have?
next: Tell me about his Connect 4 project
pages: education-usf-graduate, education-usf-undergraduate

Justin has a master's degree and a bachelor's degree from the University of South Florida (USF).

### Graduate
- **M.S. in Data Intelligence** and a **Graduate Certificate in Artificial Intelligence**, finished in 2026

### Undergraduate
- **Bachelor of Information Science**, 2024

## What are his strongest skills?
also: What are Justin's strongest skills? | What are his main skills? | What is he best at?
next: Tell me about his Connect 4 project
pages: skills, skills-llm-applications, skills-ai-machine-learning

Justin's strongest skills are the ones with a project behind them.

### Skills and projects
- **LLM applications:** the self-hosted assistant on this site
- **Deep learning and computer vision:** music genre from album art
- **Reinforcement learning:** nine Connect 4 agents
- **Machine learning:** house prices and facial recognition

## Is he open to remote work?
also: Is Justin open to remote work? | Would he work remotely? | Is he willing to relocate?
next: What is his work experience?
pages: career-direction

Yes. Justin is looking for an AI Engineer role in Tampa, Florida, or remote.

## Where is he located?
also: Where is Justin located? | Where does Justin live? | Where is he based?
next: Is he open to remote work?
pages: career-direction

Justin is in Tampa, Florida. He is looking for an AI Engineer role in Tampa or remote.

## How can I contact Justin?
also: How can I contact him? | What is his email? | How do I reach Justin?
next: Can I see his resume?
pages:

You can email Justin at [StutlerJustin@gmail.com](mailto:StutlerJustin@gmail.com) or find him on [LinkedIn](https://www.linkedin.com/in/justinstutler).

## Can I see his resume?
also: Can I see Justin's resume? | Where is his resume? | Does he have a resume?
next: What is his work experience?
pages:

Yes, here is [Justin's resume (PDF)](https://justinstutlerai.netlify.app/pdfs/Justin-Stutler-Resume.pdf).

## Where can I see his code?
also: Where can I see Justin's code? | Where can I see the Connect 4 code? | Does he have a GitHub?
next: Tell me about his Connect 4 project
pages:

Justin's public code is on [GitHub](https://github.com/JustinStutler): [this website and assistant](https://github.com/JustinStutler/resume_website) and [Connect 4](https://github.com/JustinStutler/connect4-transformer-rl). His other projects have a report on their project page.
