import { schools } from './academics-data.js';

function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
}
function link(text, href) { const a = node('a', '', text); a.href = href; return a; }
let cleanup = () => {};
export function unmountAcademics() { cleanup(); cleanup = () => {}; }

// Content is supplied from the same Markdown cache used by the original wiki.
export function buildAcademics({ features, getMeta, getHtml }) {
    const root = node('section', 'academics-journey');
    root.setAttribute('aria-label', 'Education timeline');
    root.append(node('p', 'journey-intro', 'From my first lines of code to graduate study in data intelligence.'));
    unmountAcademics();
    const layout = node('div', 'journey-layout');
    const nav = node('nav', 'journey-nav'); nav.setAttribute('aria-label', 'Jump to school');
    nav.append(node('p', 'journey-nav-label', 'Education'));
    const track = node('ol', 'journey-track');
    track.setAttribute('aria-label', 'Schools in chronological order');
    const cards = [], buttons = [];
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    let selected = null;
    const paint = index => {
        buttons.forEach((button, i) => {
            if (i === index) button.setAttribute('aria-current', 'step');
            else button.removeAttribute('aria-current');
            cards[i].classList.toggle('is-current', i === index);
        });
    };
    schools.forEach((school, i) => {
        const meta = getMeta(school.id);
        if (!meta) return;
        const button = node('button'); button.type = 'button';
        button.append(node('span', 'journey-nav-year', school.years), node('span', '', school.label));
        const stop = node('li', 'journey-stop'); stop.dataset.schoolId = school.id;
        stop.id = 'timeline-' + school.id;
        button.setAttribute('aria-controls', stop.id);
        button.addEventListener('click', () => {
            selected = cards.indexOf(stop);
            paint(selected);
            stop.scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' });
        });
        nav.append(button); buttons.push(button);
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
    const controller = new AbortController();
    let frame = 0;
    const sync = () => {
        frame = 0;
        if (!root.isConnected || selected !== null) return;
        const offset = parseFloat(getComputedStyle(cards[0]).scrollMarginTop) + 24;
        let active = 0;
        cards.forEach((card, i) => { if (card.getBoundingClientRect().top <= offset) active = i; });
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) active = cards.length - 1;
        paint(active);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const manualScroll = () => { selected = null; schedule(); };
    window.addEventListener('scroll', schedule, { passive: true, signal: controller.signal });
    window.addEventListener('resize', schedule, { passive: true, signal: controller.signal });
    window.addEventListener('wheel', manualScroll, { passive: true, signal: controller.signal });
    window.addEventListener('touchstart', manualScroll, { passive: true, signal: controller.signal });
    window.addEventListener('scrollend', () => { selected = null; }, { signal: controller.signal });
    window.addEventListener('keydown', e => {
        if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) manualScroll();
    }, { signal: controller.signal });
    cleanup = () => { controller.abort(); cancelAnimationFrame(frame); };
    layout.append(nav, track); root.append(layout);
    const resources = node('div', 'journey-resources');
    resources.append(link('Academic foundations', '#/wiki/skills-academic-foundations'), link('Graduate study & GRE scores', '#/wiki/education-usf-graduate'));
    root.append(resources);
    paint(0);
    schedule();
    return root;
}
