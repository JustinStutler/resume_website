// Examples from the Qwen 2.5 7B chat on December 21, 2026.
// The generated project answer is shortened to its first sentence.
// These are examples. The chat timeline shows each visitor’s actual run.
export const nodes = [
    { id: 'question', color: 'ink-soft', title: 'Your question', note: 'In your browser',
      what: 'The chat sends your question and the last few messages to a small server on my PC.', why: 'If you say hi or thanks, the server has a reply ready and skips the rest.' },
    { id: 'prepared', color: 'ink-soft', title: 'Preset reply?', note: 'Close match',
      what: 'I wrote answers to questions I get a lot. The server checks the wording first. If that misses, a small model called nomic-embed-text checks for a very close match in meaning.', why: 'If I’ve already answered it, there’s no reason to wait for Qwen to write it again.' },
    { id: 'scope', color: 'ink-soft', title: 'On topic?', note: 'Qwen · Call 1',
      what: 'The server checks if Qwen 2.5 7B is loaded, then asks it one thing. Is this about me, my work or the site?', why: '“Did he use Python?” is about me. “Write me a Python script” is asking for help with code. I check that before searching.' },
    { id: 'search', color: 'ink-soft', title: 'Hybrid search', note: 'Text + vectors',
      what: 'BM25 looks for the words you used. The embedding model helps find sections that mean the same thing. The server combines both rankings and takes up to eight sections.', why: 'If you ask a follow-up like “What tools did he use?” I also search it with your last question.' },
    { id: 'write', color: 'ink-soft', title: 'Write a reply', note: 'Qwen · Call 2',
      what: 'Qwen gets the sections, a few key facts and the recent conversation. I ask it to keep the answer short and give the actual result when there is one.', why: 'You can start reading while it’s still writing.' },
    { id: 'reply', color: 'path-answer', title: 'Answer', note: 'In the chat',
      what: 'The chat links to the public pages the search found. You can open the timeline to see how long each step took.', why: 'You can read the full write-up if you want more detail.' },
    { id: 'offline', color: 'path-offline', title: 'Offline note', note: 'Try again later',
      what: 'If my PC is off, the chat shows my email once the connection fails or times out.', why: 'Netlify hosts the site separately, so you can still look around.' },
    { id: 'ready', color: 'path-prepared', title: 'My answer', note: 'Written by me',
      what: 'The server sends the answer I wrote along with links to the pages it’s about.', why: 'That skips the topic check, the page search and the wait for Qwen.' },
    { id: 'refuse', color: 'path-refused', title: 'Polite no', note: 'Stops here',
      what: 'When Qwen says it’s off topic, the server sends a short reply I wrote.', why: 'It doesn’t have to search my pages or write an answer to a question about something else.' },
    { id: 'wiki', color: 'ink-soft', title: 'Search index', note: 'My pages, in sections',
      what: 'When the server starts, it breaks my pages and a few private notes into sections. It reuses saved vectors for sections that haven’t changed.', why: 'I used to have the AI pick which pages to open. Now the server finds the sections itself. Even while the vectors load, it can search by keyword.' },
    { id: 'unsure', color: 'path-unsure', title: 'Not sure', note: 'Ask me directly',
      what: 'I ask Qwen to say when it can’t find the answer and give you my email.', why: 'A question can be about me even if I’ve never written about it.' }
];

// `main` lines are the normal route (solid), `stop` lines end it another way (dashed),
// and `read` lines link search to the vector index (dotted, arrows both ways: the question's
// vector goes down to the index and the matching sections come back up). `both` draws both arrows.
export const edges = [
    { id: 'question-prepared', kind: 'main', from: 'question', to: 'prepared' },
    { id: 'question-offline', kind: 'stop', from: 'question', to: 'offline', label: 'PC off' },
    { id: 'prepared-ready', kind: 'stop', from: 'prepared', to: 'ready', label: 'Yes' },
    { id: 'prepared-scope', kind: 'main', from: 'prepared', to: 'scope', label: 'No' },
    { id: 'scope-refuse', kind: 'stop', from: 'scope', to: 'refuse', label: 'No' },
    { id: 'scope-search', kind: 'main', from: 'scope', to: 'search', label: 'Yes' },
    { id: 'search-wiki', kind: 'read', from: 'search', to: 'wiki', both: true },
    { id: 'search-write', kind: 'main', from: 'search', to: 'write' },
    { id: 'write-reply', kind: 'main', from: 'write', to: 'reply' },
    { id: 'write-unsure', kind: 'stop', from: 'write', to: 'unsure' }
];

// Each situation has one `color` (a --path-* token). A step stands at a node, having travelled
// `via` an edge. `uses` lights up what it reads from. `shows` is the real data at that moment:
// a quote, or a list of pages.
export const scenarios = [
    {
        id: 'answered', label: 'A normal question', color: 'path-answer',
        steps: [
            { at: 'question', title: 'You ask a question', text: 'Here’s one I tried. The chat sends the question to my PC.',
              shows: { quote: 'Tell me about the house prices project' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'I haven’t written a reply for this one. Neither the wording nor the meaning matches closely enough.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'Qwen is already loaded. The first time I call it, I just ask if the question is about me or my site. This one’s about my project.',
              shows: { quote: 'On topic: yes' } },
            { at: 'search', via: 'scope-search', uses: ['search-wiki'], title: 'Hybrid search', text: 'The server looks for “house prices” and sections about the same subject. It found eight sections on five pages. These are the public ones.',
              shows: { pages: [{ name: 'House Prices', picked: true }, { name: 'When You Ask a Question' }, { name: 'Projects' }, { name: 'Robot localization' }] } },
            { at: 'write', via: 'search-write', title: 'Write the answer', text: 'I call Qwen a second time with those sections, a few key facts and the recent chat. This time it writes the answer.',
              shows: { quote: 'Reading 8 sections' } },
            { at: 'reply', via: 'write-reply', title: 'The answer is done', text: 'This one took about 2.4 seconds on my PC. You can start reading before it’s done. Here’s the first sentence.',
              shows: { quote: 'Justin developed a comprehensive machine learning pipeline for predicting residential home sale prices in Ames, Iowa, achieving an RMSLE of 0.1031 through multiple models, extensive feature engineering, and hyperparameter tuning with Optuna.' } }
        ]
    },
    {
        id: 'prepared', label: 'A common question', color: 'path-prepared',
        steps: [
            { at: 'question', title: 'You ask something people often ask', text: 'It starts the same way as any other question.',
              shows: { quote: 'Which Connect 4 agent won?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'Yes. The wording matches a question I answered myself.',
              shows: { quote: 'Preset answer: found one' } },
            { at: 'ready', via: 'prepared-ready', title: 'It comes back right away', text: 'The server sends my answer as I wrote it. It never has to call Qwen.',
              shows: { quote: 'The Transformer DQN with prioritized experience replay won Justin’s Connect 4 tournament at 1282.2 Elo, 201 Elo above the plain Transformer DQN.' } }
        ]
    },
    {
        id: 'off-topic', label: 'Off topic', color: 'path-refused',
        steps: [
            { at: 'question', title: 'Someone asks about something else', text: 'It takes the same first steps as any other question.',
              shows: { quote: 'What is the capital of France?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'No match, so Qwen checks the topic.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'It isn’t, so it never reaches my pages or the answer step.',
              shows: { quote: 'On topic: no' } },
            { at: 'refuse', via: 'scope-refuse', title: 'A set reply goes back', text: 'Qwen only made the decision. The server sends a reply I wrote and stops there.',
              shows: { quote: 'I’m only able to answer questions about Justin Stutler: his background, education, skills, projects, and experience. Is there something about Justin I can help you with?' } }
        ]
    },
    {
        id: 'unknown', label: 'Not on my pages', color: 'path-unsure',
        steps: [
            { at: 'question', title: 'A fair question I never wrote about', text: 'It’s about me, but no page covers it.',
              shows: { quote: 'What is Justin’s favorite movie?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'No match, so Qwen checks the topic.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'Yes, so it goes on.',
              shows: { quote: 'On topic: yes' } },
            { at: 'search', via: 'scope-search', uses: ['search-wiki'], title: 'Hybrid search', text: 'It still found eight sections. These are the public pages that came up. Neither says what my favorite movie is.',
              shows: { pages: [{ name: 'Facial recognition' }, { name: 'USF graduate' }] } },
            { at: 'write', via: 'search-write', title: 'Write the answer', text: 'It’s missing from the sections and the facts I give Qwen. I ask it to say so when that happens.',
              shows: { quote: 'Reading 8 sections' } },
            { at: 'unsure', via: 'write-unsure', title: 'It admits it doesn’t know', text: 'You get my email so you can ask me yourself.',
              shows: { quote: 'I don’t have specific information about that in my knowledge base. You can reach Justin directly at StutlerJustin@gmail.com.' } }
        ]
    },
    {
        id: 'offline', label: 'My PC is off', color: 'path-offline',
        steps: [
            { at: 'question', title: 'You ask while my PC is off', text: 'The website is hosted separately, so it still works. The chat needs my PC.',
              shows: { quote: 'Tell me about Justin’s projects' } },
            { at: 'offline', via: 'question-offline', title: 'The chat can’t connect', text: 'Once the connection fails or times out, you can try again or email me.',
              shows: { quote: 'The AI assistant is temporarily unavailable, so I can’t answer right now. Please try again later, browse the wiki above, or reach Justin directly at StutlerJustin@gmail.com.' } }
        ]
    }
];
