// The animated walkthrough on How This Website Works.
// Questions, steps and answers are from real runs of the chat on December 10, 2026
// (answers are trimmed to their first sentence). Update them if server/pipeline.py or
// server/scope_guard.py changes what happens at a step.

// Boxes are plain; only the outcome boxes have a color. Each situation (a path through the
// boxes) has ONE color, used for its dot, its lines and its tab, and the chat's step timeline
// uses the same colors: green answered, gold preset answer, red off topic, orange not sure,
// gray offline. `what` and `why` are the pop-up.
export const nodes = [
    { id: 'question', color: 'ink-soft', title: 'Your question', note: 'In your browser',
      what: 'You type a question in the chat. It goes to a small server on my PC.', why: 'The website and the AI are separate, so the site keeps working even when the AI is off.' },
    { id: 'prepared', color: 'ink-soft', title: 'Preset query?', note: 'Asked often',
      what: 'The server checks the question against a short list of common questions I answered myself, by its wording or, when it is very close, by its meaning.', why: 'Common questions get a checked answer right away, with no AI needed.' },
    { id: 'scope', color: 'ink-soft', title: 'Is it on topic?', note: 'Yes or no',
      what: 'The AI decides if the question is about me or this site.', why: 'Stopping early keeps the assistant on topic and saves time.' },
    { id: 'search', color: 'ink-soft', title: 'Hybrid search', note: 'Keywords + vectors',
      what: 'A small embedding model turns the question into a vector, which is compared with the vector of every section in the index. Keyword matching (BM25) ranks the same sections, and the two rankings are merged. The best sections, up to 8, are pulled in.', why: 'It takes a few hundredths of a second. The site used to have the AI read a map of my pages and pick which to open, which was much slower for about the same answers.' },
    { id: 'write', color: 'ink-soft', title: 'Write the answer', note: 'From those sections',
      what: 'The AI model on my PC reads the sections the search pulled in and writes a reply. You see it as it is written.', why: 'It is told to use only those sections, so it has less room to make things up.' },
    { id: 'reply', color: 'path-answer', title: 'Answer', note: 'With its sources',
      what: 'The answer shows up in the chat, with the pages it came from and the time each step took.', why: 'You can open those pages and check it yourself.' },
    { id: 'offline', color: 'path-offline', title: 'Offline note', note: 'Try again later',
      what: 'If my PC is off, the chat says so and gives you my email.', why: 'A clear message is better than a spinner that never ends.' },
    { id: 'ready', color: 'path-prepared', title: 'Preset answer', note: 'Written by me',
      what: 'The answer I wrote for that question, sent straight back.', why: 'Instant, and I know every word of it is right.' },
    { id: 'refuse', color: 'path-refused', title: 'Polite no', note: 'Stops here',
      what: 'Off-topic questions get the same short reply every time.', why: 'The server sends it, not the AI, so nobody can talk it into saying something else.' },
    { id: 'wiki', color: 'ink-soft', title: 'Vector index', note: 'My pages, in sections',
      what: 'Every page on this site, plus a few private notes, cut into sections. Each section is turned into a vector once, when the server starts, and kept on disk, so a search only has to embed the question.', why: 'The index is built from the same pages you read, so when I fix a page, the website and the AI are both up to date.' },
    { id: 'unsure', color: 'path-unsure', title: 'Not sure', note: 'Says so honestly',
      what: 'If the sections don’t cover it, the assistant is told to say so and share my email.', why: 'Saying “I don’t know” is better than a confident wrong answer.' }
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
            { at: 'question', title: 'You ask a question', text: 'Your browser sends it to a server running on my own PC.',
              shows: { quote: 'Tell me about the house prices project' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'Not for this one, so the AI is needed.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'The AI answers only yes or no. This one is about my project, so it goes on.',
              shows: { quote: 'On topic: yes' } },
            { at: 'search', via: 'scope-search', uses: ['search-wiki'], title: 'Hybrid search', text: 'The question becomes a vector and is matched against the index by meaning, while keyword matching runs alongside. The 8 best sections are pulled in. These are the pages they came from.',
              shows: { pages: [{ name: 'House Prices', picked: true }, { name: 'Projects' }, { name: 'Robot localization' }, { name: 'Album art capstone' }] } },
            { at: 'write', via: 'search-write', title: 'Write the answer', text: 'The AI reads those sections and writes from them, not from memory. The words appear in the chat as it writes.',
              shows: { quote: 'Reading 8 sections' } },
            { at: 'reply', via: 'write-reply', title: 'The answer is done', text: 'About 8 seconds from question to finished answer, with the pages it came from.',
              shows: { quote: 'Justin developed an end-to-end machine learning pipeline to predict residential home sale prices in Ames, Iowa, as part of the Kaggle House Prices competition.' } }
        ]
    },
    {
        id: 'prepared', label: 'A common question', color: 'path-prepared',
        steps: [
            { at: 'question', title: 'You ask something people often ask', text: 'It starts the same way as any other question.',
              shows: { quote: 'Which Connect 4 agent won?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'Yes. It matches one of the questions I answered myself.',
              shows: { quote: 'Preset answer: found one' } },
            { at: 'ready', via: 'prepared-ready', title: 'It comes back right away', text: 'No AI step at all, so it arrives almost instantly.',
              shows: { quote: 'The Transformer DQN with prioritized experience replay won Justin’s Connect 4 tournament at 1282.2 Elo, 201 Elo above the plain Transformer DQN.' } }
        ]
    },
    {
        id: 'off-topic', label: 'Off topic', color: 'path-refused',
        steps: [
            { at: 'question', title: 'Someone asks about something else', text: 'It takes the same first steps as any other question.',
              shows: { quote: 'What is the capital of France?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'No, so it goes to the AI.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'It isn’t, so it never reaches my pages or the answer step.',
              shows: { quote: 'On topic: no' } },
            { at: 'refuse', via: 'scope-refuse', title: 'A set reply goes back', text: 'The server sends the same words every time. The AI doesn’t write it, so it can’t be talked out of it.',
              shows: { quote: 'I’m only able to answer questions about Justin Stutler: his background, education, skills, projects, and experience. Is there something about Justin I can help you with?' } }
        ]
    },
    {
        id: 'unknown', label: 'Not on my pages', color: 'path-unsure',
        steps: [
            { at: 'question', title: 'A fair question I never wrote about', text: 'It’s about me, but no page covers it.',
              shows: { quote: 'What is Justin’s favorite movie?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'No, so it goes to the AI.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'Yes, so it goes on.',
              shows: { quote: 'On topic: yes' } },
            { at: 'search', via: 'scope-search', uses: ['search-wiki'], title: 'Hybrid search', text: 'The search always pulls in its closest sections, but none of them mention movies.',
              shows: { pages: [{ name: 'Facial recognition' }, { name: 'USF graduate' }] } },
            { at: 'write', via: 'search-write', title: 'Write the answer', text: 'The movie isn’t in those sections. The AI is told to say so instead of guessing.',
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
            { at: 'offline', via: 'question-offline', title: 'The chat tells you right away', text: 'Nothing answers, so the page shows this note instead of leaving you waiting.',
              shows: { quote: 'The AI assistant is temporarily unavailable, so I can’t answer right now. Please try again later, browse the wiki above, or reach Justin directly at StutlerJustin@gmail.com.' } }
        ]
    }
];
