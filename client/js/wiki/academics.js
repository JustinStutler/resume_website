import { schools } from './academics-data.js';

function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
}
function link(text, href) { const a = node('a', '', text); a.href = href; return a; }

// Content is supplied from the same Markdown cache used by the original wiki.
export function buildAcademics({ features, getMeta, getHtml }) {
    const root = node('section', 'academics-journey');
    root.setAttribute('aria-label', 'Education timeline');
    root.append(node('p', 'journey-intro', 'From my first lines of code to graduate study in data intelligence.'));
    const toolbar = node('div', 'journey-toolbar');
    toolbar.append(node('p', '', '2015–2026 · Five chapters of learning'));
    const controls = node('div', 'journey-controls');
    const previous = node('button', '', 'Previous');
    const next = node('button', '', 'Next');
    previous.type = next.type = 'button';
    controls.append(previous, next); toolbar.append(controls); root.append(toolbar);
    const nav = node('nav', 'journey-nav'); nav.setAttribute('aria-label', 'Jump to school');
    const track = node('ol', 'journey-track'); track.tabIndex = 0;
    track.setAttribute('aria-label', 'Schools in chronological order; scroll horizontally to explore');
    const cards = [], buttons = [];
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const position = i => Math.max(0, Math.min(track.scrollWidth - track.clientWidth,
        cards[i].offsetLeft - cards[0].offsetLeft - (track.clientWidth - cards[i].offsetWidth) / 2));
    const move = i => track.scrollTo({ left: position(i), behavior: reduced() ? 'instant' : 'smooth' });
    schools.forEach((school, i) => {
        const meta = getMeta(school.id);
        if (!meta) return;
        const button = node('button', '', school.label); button.type = 'button';
        button.addEventListener('click', () => move(i)); nav.append(button); buttons.push(button);
        const stop = node('li', 'journey-stop'); stop.dataset.schoolId = school.id;
        stop.append(node('div', 'journey-year', school.years));
        const card = node('div', 'school-card');
        if (features['school-photos']) {
            const figure = node('figure', 'school-photo');
            const img = node('img'); img.src = school.photo.src; img.alt = school.photo.alt;
            img.width = 960; img.height = 640; img.loading = i < 2 ? 'eager' : 'lazy';
            img.addEventListener('error', () => { img.replaceWith(node('p', 'photo-fallback', school.photo.alt + ' · Photo unavailable')); }, { once: true });
            const caption = node('figcaption');
            caption.append(link('Photo: ' + school.photo.author, school.photo.source), document.createTextNode(' · '), link(school.photo.license, school.photo.licenseUrl));
            figure.append(img, caption); card.append(figure);
        }
        const content = node('div', 'school-content');
        content.append(node('p', 'school-stage', school.stage), node('h2', 'school-title', meta.title));
        if (features['academic-facts']) {
            const source = node('div'); source.innerHTML = getHtml(meta);
            const facts = node('dl', 'school-facts');
            for (const heading of source.querySelectorAll('h3')) {
                const value = heading.nextElementSibling;
                if (value?.tagName !== 'P') continue;
                const item = node('div'); item.append(node('dt', '', heading.textContent), node('dd', '', value.textContent)); facts.append(item);
            }
            content.append(facts);
            const highlights = source.querySelector('ul');
            if (highlights) {
                const details = node('details', 'school-highlights');
                details.append(node('summary', '', 'Study highlights'), highlights.cloneNode(true)); content.append(details);
            }
            if (!facts.children.length) content.append(node('p', '', meta.summary));
        } else content.append(node('p', 'school-summary', meta.summary));
        content.append(link('Full academic record', '#/wiki/' + school.id));
        card.append(content); stop.append(card); track.append(stop); cards.push(stop);
    });
    let active = 0;
    const sync = () => {
        active = cards.reduce((best, card, i) => Math.abs(position(i) - track.scrollLeft) < Math.abs(position(best) - track.scrollLeft) ? i : best, 0);
        buttons.forEach((b, i) => b.setAttribute('aria-current', String(i === active)));
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    previous.addEventListener('click', () => move(Math.max(0, active - 1)));
    next.addEventListener('click', () => move(Math.min(cards.length - 1, active + 1)));
    track.addEventListener('scroll', sync, { passive: true });
    track.addEventListener('keydown', e => {
        if (e.target !== track || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        move(e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : Math.max(0, Math.min(cards.length - 1, active + (e.key === 'ArrowRight' ? 1 : -1))));
    });
    root.append(nav, track, node('p', 'journey-hint', 'Scroll sideways, use the school tabs, or focus the timeline and use your arrow keys.'));
    const resources = node('div', 'journey-resources');
    resources.append(link('Academic foundations', '#/wiki/skills-academic-foundations'), link('Graduate study & GRE scores', '#/wiki/education-usf-graduate'));
    root.append(resources);
    requestAnimationFrame(sync);
    return root;
}
