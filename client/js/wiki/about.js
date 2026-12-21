// Keep the explanation below the walkthrough in the same sections as the other pages.
import { buildWalkthrough } from './walkthrough.js';

export function buildAbout() {
    return [
        { meta: { id: 'follow', title: 'Follow a Question' }, contents: { note: 'See it work' }, body: buildWalkthrough() },
        {
            meta: { id: 'search', title: 'How It Finds the Right Page' },
            contents: { note: 'The search' },
            html: `<p>I used to give the AI a list of my pages and ask which ones it wanted to read. It took a while, and sometimes it picked the wrong one.</p>
                <p>Now if you ask “Which Connect 4 agent won?” I already have an answer written. Ask how I trained the agents and the server looks for the words you used and sections that mean the same thing. It combines the two lists and sends Qwen up to eight sections.</p>
                <p>That’s <a href="#/wiki/query-flow">how the chat searches</a>. The search box at the top of the site just looks through <a href="#/wiki/site-pages">the pages in your browser</a>.</p>`
        },
        {
            meta: { id: 'model', title: 'Why I Went With the Smaller Model' },
            contents: { note: 'What I tried' },
            html: `<p>I tried five models on my PC with the same 16 questions. I turned off the answers I’d written ahead of time so the models had to do the work. Four of the questions were off topic.</p>
                <p>When I had Qwen check the topic first, both the 7B and 14B versions of Qwen 2.5 passed all 16 tests. The smaller one fit entirely on my graphics card and took <strong>1.41 seconds</strong> on average, down from <strong>3.54 seconds</strong>. That includes the four short replies. For the other 12, the first words showed up in about 1.2 seconds and the answer was done in about 1.8.</p>
                <p>I also tried having the 7B model decide if the question was about me and write the answer in one go. That saved about a tenth of a second, but it missed all four off-topic questions. I kept the two steps.</p>
                <p>These were local tests with the model already loaded. I checked for specific words and numbers and whether it answered or turned the question down. You can see <a href="#/wiki/tech-stack">what it runs on</a> here.</p>`
        }
    ];
}
