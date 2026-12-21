// What the site runs on. No longer shown on the About page; docs/make-runs-on.mjs draws the readme picture from it.
export const ideas = [
    { color: 'accent', title: 'Preset answers first', text: 'Questions people ask often get an answer I wrote and checked myself, right away.',
      how: 'The question is matched by its wording, or by its meaning when it is very close. Anything else goes on to the AI, since a near miss would answer the wrong question.' },
    { color: 'green', title: 'Look it up, don’t guess', text: 'The server finds the sections of my pages that fit, and the AI answers from them, like an open-book test.',
      how: 'This is retrieval-augmented generation (RAG). Sections are ranked by matching words (BM25) and by meaning (embeddings), and the two rankings are combined. It takes a few hundredths of a second.' },
    { color: 'accent', title: 'Be honest about limits', text: 'If my pages don’t have the answer, the assistant is told to say so and give you my email.',
      how: 'Short, focused pages help here. Early versions sometimes opened the wrong page or lost track in long chats. Clear names and shorter pages fixed both.' },
    { color: 'green', title: 'Plan for things going wrong', text: 'If the server is unavailable or the model times out, you get a clear message and the rest of the site still works.',
      how: 'Off-topic questions are stopped by a yes-or-no check first. Empty answers are tried again, slow ones are stopped after two minutes, and there is a limit on how many questions each visitor can ask.' }
];

// `icon` names a glyph in walk-diagram.js.
export const parts = [
    { color: 'accent', icon: 'question', title: 'Website', text: 'The pages you see and the chat box.', tools: 'JavaScript, HTML, CSS, Netlify' },
    { color: 'green', icon: 'server', title: 'Server', text: 'Takes each question through the steps above.', tools: 'Python, Flask, Tailscale' },
    { color: 'accent', icon: 'write', title: 'AI models', text: 'Two models run on a locally hosted server. One writes answers and one helps search.', tools: 'Qwen 2.5 7B, nomic-embed-text, Ollama' },
    { color: 'green', icon: 'wiki', title: 'Knowledge', text: 'My pages, cut into sections and kept as vectors for hybrid search.', tools: 'Markdown, BM25, vectors' }
];

