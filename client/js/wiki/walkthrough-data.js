// The animated walkthrough on How This Website Works.
// Questions, steps and answers are from real runs of the chat on December 21, 2026
// (answers are trimmed to their first sentence). Update them if server/pipeline.py or
// server/scope_guard.py changes what happens at a step.

// Boxes are plain; only the outcome boxes have a color. Each situation (a path through the
// boxes) has ONE color, used for its dot, its lines and its tab, and the chat's step timeline
// uses the same colors: green answered, gold preset answer, red off topic, orange not sure,
// gray offline. `what` and `why` are the pop-up.
export const nodes = [
    { id: 'question', color: 'ink-soft', title: 'Your question', note: 'In your browser',
      what: 'Your browser sends your question to a locally hosted server.', why: 'The website is hosted separately, so you can still browse it if the chat server is unavailable.' },
    { id: 'prepared', color: 'ink-soft', title: 'Preset query?', note: 'Asked often',
      what: 'The server checks for a close match in wording or meaning with a question I’ve already answered.', why: 'The server can return a reviewed answer without generating a new one.' },
    { id: 'scope', color: 'ink-soft', title: 'Is it on topic?', note: 'Yes or no',
      what: 'The AI decides if the question is about me or this site.', why: 'Stopping early keeps the assistant on topic and saves time.' },
    { id: 'search', color: 'ink-soft', title: 'Hybrid search', note: 'Keywords + vectors',
      what: 'A small embedding model turns the question into a vector, which is compared with the vector of every section in the index. Keyword matching (BM25) ranks the same sections, and the two rankings are merged. The best sections, up to 8, are pulled in.', why: 'It takes a few hundredths of a second. The site used to have the AI read a map of my pages and pick which to open, which was much slower for about the same answers.' },
    { id: 'write', color: 'ink-soft', title: 'Write the answer', note: 'From those sections',
      what: 'The model uses the selected sections and a short list of key facts to write a reply. The answer appears as the model writes it.', why: 'Using the source material helps keep the answer accurate.' },
    { id: 'reply', color: 'path-answer', title: 'Answer', note: 'From my pages',
      what: 'The answer shows up in the chat, with the time each step took and the total time.', why: 'You can see what the assistant did and where the time went.' },
    { id: 'offline', color: 'path-offline', title: 'Unavailable', note: 'Try again later',
      what: 'If the browser can’t reach the server, the chat displays a notice and my email address.', why: 'You can still browse the site or contact me directly.' },
    { id: 'ready', color: 'path-prepared', title: 'Preset answer', note: 'Written by me',
      what: 'The server returns the answer I wrote for that question.', why: 'I can review these answers in advance.' },
    { id: 'refuse', color: 'path-refused', title: 'Out of scope', note: 'Stops here',
      what: 'Off-topic questions get the same short reply every time.', why: 'A preset response keeps the assistant focused on my work and this site.' },
    { id: 'wiki', color: 'ink-soft', title: 'Vector index', note: 'My pages, in sections',
      what: 'Every page on this site, plus a few private notes, cut into sections. Each section is turned into a vector once, when the server starts, and kept on disk, so a search only has to embed the question.', why: 'The index is built from the same pages you read, so when I fix a page and restart the server, the website and the AI both have it.' },
    { id: 'unsure', color: 'path-unsure', title: 'No answer', note: 'Contact by email',
      what: 'If the sections don’t cover it, the assistant is told to say so and share my email.', why: 'Saying “I don’t know” is better than a confident wrong answer.' }
];

// `main` lines are the normal route (solid), `stop` lines end it another way (dashed),
// and `read` lines link search to the vector index (dotted, arrows both ways: the question's
// vector goes down to the index and the matching sections come back up). `both` draws both arrows.
export const edges = [
    { id: 'question-prepared', kind: 'main', from: 'question', to: 'prepared' },
    { id: 'question-offline', kind: 'stop', from: 'question', to: 'offline', label: 'Offline' },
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
        id: 'answered', label: 'Standard query', color: 'path-answer',
        steps: [
            { at: 'question', title: 'You ask a question', text: 'Your browser sends the question to the chat server.',
              shows: { quote: 'Tell me about the house prices project' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'There’s no preset match, so the server checks the scope.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'The question is about one of my projects, so the server searches my pages.',
              shows: { quote: 'On topic: yes' } },
            { at: 'search', via: 'scope-search', uses: ['search-wiki'], title: 'Hybrid search', text: 'The server compares keywords and meaning to select up to eight sections. These are the pages it found.',
              shows: { pages: [{ name: 'House Prices', picked: true }, { name: 'Projects' }, { name: 'Robot localization' }] } },
            { at: 'write', via: 'search-write', title: 'Write the answer', text: 'The model uses those sections and key facts to write an answer. You see it as it’s written.',
              shows: { quote: 'Reading 8 sections' } },
            { at: 'reply', via: 'write-reply', title: 'Answer in the chat', text: 'The chat shows the answer, with how long each step took and the total time.',
              shows: { quote: 'Justin developed a comprehensive machine learning pipeline for predicting residential home sale prices in Ames, Iowa, as part of his Kaggle House Prices competition entry.' } }
        ]
    },
    {
        id: 'prepared', label: 'Preset query', color: 'path-prepared',
        steps: [
            { at: 'question', title: 'You ask a common question', text: 'Your browser sends the question to the chat server.',
              shows: { quote: 'Which Connect 4 agent won?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'Yes. It matches one of the questions I answered myself.',
              shows: { quote: 'Preset answer: found one' } },
            { at: 'ready', via: 'prepared-ready', title: 'Preset answer returned', text: 'The server returns my answer without generating a new one.',
              shows: { quote: 'The Transformer DQN with prioritized experience replay won Justin’s Connect 4 tournament at 1282.2 Elo, 201 Elo above the plain Transformer DQN.' } }
        ]
    },
    {
        id: 'off-topic', label: 'Not within scope', color: 'path-refused',
        steps: [
            { at: 'question', title: 'You ask an unrelated question', text: 'The server checks for a preset answer first.',
              shows: { quote: 'What is the capital of France?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'There’s no match, so the server checks the scope.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'The question falls outside the scope of this site, so the search step is skipped.',
              shows: { quote: 'On topic: no' } },
            { at: 'refuse', via: 'scope-refuse', title: 'Scope notice', text: 'The server returns a short message explaining what the assistant can answer.',
              shows: { quote: 'I’m only able to answer questions about Justin Stutler: his background, education, skills, projects, and experience. Is there something about Justin I can help you with?' } }
        ]
    },
    {
        id: 'unknown', label: 'No matching context', color: 'path-unsure',
        steps: [
            { at: 'question', title: 'You ask about a personal detail', text: 'The question is about me, but I haven’t covered it on the site.',
              shows: { quote: 'What is Justin’s favorite movie?' } },
            { at: 'prepared', via: 'question-prepared', title: 'Is there a preset answer?', text: 'There’s no match, so the server checks the scope.',
              shows: { quote: 'Preset answer: none for this question' } },
            { at: 'scope', via: 'prepared-scope', title: 'Is this about Justin?', text: 'Yes. The server searches my pages for an answer.',
              shows: { quote: 'On topic: yes' } },
            { at: 'search', via: 'scope-search', uses: ['search-wiki'], title: 'Hybrid search', text: 'The search returns the closest matches, but none identify my favorite movie.',
              shows: { pages: [{ name: 'Facial recognition' }, { name: 'USF graduate' }] } },
            { at: 'write', via: 'search-write', title: 'Write the answer', text: 'The model checks whether the selected sections support an answer.',
              shows: { quote: 'Reading 8 sections' } },
            { at: 'unsure', via: 'write-unsure', title: 'No matching context', text: 'The assistant explains what’s missing and shares my email so you can ask me directly.',
              shows: { quote: 'I don’t have specific information about that in my knowledge base. You can reach Justin directly at StutlerJustin@gmail.com.' } }
        ]
    },
    {
        id: 'offline', label: 'Cannot contact server', color: 'path-offline',
        steps: [
            { at: 'question', title: 'The server is unreachable', text: 'Your browser can’t reach the chat server. The rest of the site is hosted separately and stays available.',
              shows: { quote: 'Tell me about Justin’s projects' } },
            { at: 'offline', via: 'question-offline', title: 'Chat unavailable', text: 'The chat suggests trying again later or contacting me by email.',
              shows: { quote: 'The AI assistant is temporarily unavailable, so I can’t answer right now. Please try again later, browse the wiki above, or reach Justin directly at StutlerJustin@gmail.com.' } }
        ]
    }
];
