// js/wiki/icons.js
// One small line glyph per section, shared by the top nav chips and the home index
// chips so the two navigations stay identical. Stroke icons (not filled) so they
// inherit the chip's section color via currentColor and stay legible at 16px.

const SECTION_ICON_PATHS = {
    // mortarboard. Ink starts at x=3.1 (not 2) so its left slack matches the other
    // glyphs; the chips compensate for a uniform slack, so an outlier reads misaligned.
    academics: '<path d="M3.1 8.5 12 4.3l8.9 4.2-8.9 4.2L3.1 8.5z"/><path d="M6.5 10.6V15c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.4"/>',
    // briefcase
    career: '<rect x="2.5" y="7.5" width="19" height="12.5" rx="2.5"/><path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5"/><path d="M2.5 13h19"/>',
    // terminal
    projects: '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M7 9.5 10 12l-3 2.5"/><path d="M12.5 15h4.5"/>',
    // wrench
    skills: '<path d="M15.2 3.6a5.5 5.5 0 0 0-6.6 7.1L3.5 15.8a2 2 0 0 0 2.8 2.8l5.1-5.1a5.5 5.5 0 0 0 7.1-6.6l-3.1 3.1-2.9-.7-.7-2.9 3.4-2.8z"/>',
    // coffee cup
    personal: '<path d="M4 8h13v6.5a4.5 4.5 0 0 1-4.5 4.5h-4A4.5 4.5 0 0 1 4 14.5V8z"/><path d="M17 9.5h1.8a2.7 2.7 0 0 1 0 5.4H17"/><path d="M7.5 3v2M11 3v2"/>',
    // asterisk / spark, widened so its ink slack matches the other glyphs (see above)
    'about-this-website': '<path d="M12 3.5v17M3.7 7.45l16.6 9.1M3.7 16.55l16.6-9.1"/>'
};

// Every leaf page gets its OWN glyph. Reusing one section glyph across a section's
// cards makes a page harder to scan, since the icons stop distinguishing anything.
// Anything unlisted still falls back to its section glyph via pageIcon().
const PAGE_ICON_PATHS = {
    // The root of the wiki gets its own mark; it is not part of any section, so it has
    // nothing to inherit.
    'justin-stutler': '<path d="M12 3.2l2.3 5.4 5.4 2.3-5.4 2.3L12 18.6l-2.3-5.4L4.3 10.9l5.4-2.3z"/>',

    // --- Academics: the glyphs progress with the schooling itself, school building
    // -> open book -> stacked books -> certificate -> laurel.
    'education-milton-high-school': '<path d="M12 2.5v3"/><path d="M12 5.5h4.5L15 7.6l1.5 2.1H12"/><path d="M4 21V11l8-3.6 8 3.6v10"/><path d="M10 21v-4.5h4V21"/>',
    // UNG (Fall 2018) precedes Kennesaw (2020), so it takes the earlier glyph: the
    // progression must follow the dates, not the order the cards happen to render in.
    'education-university-of-north-georgia': '<path d="M12 7.5C10.5 6 8 5.5 4 5.5v12c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-12c-4 0-6.5.5-8 2z"/><path d="M12 7.5v14"/>',
    'education-kennesaw-state-university': '<rect x="3" y="15.5" width="18" height="4.5" rx="1.2"/><rect x="4.5" y="10.5" width="15" height="4.5" rx="1.2"/><rect x="6" y="5.5" width="12" height="4.5" rx="1.2"/>',
    'education-usf-undergraduate': '<rect x="4" y="4" width="13" height="13" rx="2"/><path d="M7.5 8.5h6M7.5 12h6"/><circle cx="17" cy="17.5" r="3"/><path d="M17 20.5v1.5"/>',
    // Top of the progression, so a laurel rather than the mortarboard: the mortarboard
    // is the Academics section's own mark and no glyph is used twice.
    'education-usf-graduate': '<path d="M9.5 20.2c-3.3-1.7-5-4.8-5-8.9 0-3.7 1.7-6.8 5-9.1"/><path d="M14.5 20.2c3.3-1.7 5-4.8 5-8.9 0-3.7-1.7-6.8-5-9.1"/><path d="M12 9.8v7.4"/><path d="m9.4 12.4 2.6 2.2 2.6-2.2"/>',

    // --- Career
    'magmutual-insurance': '<path d="M12 3 19.5 6v6c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V6L12 3z"/><path d="m9 12 2 2 4-4"/>',
    piehole: '<path d="M12 3.5 20.4 18.3a1.1 1.1 0 0 1-1 1.7H4.6a1.1 1.1 0 0 1-1-1.7L12 3.5z"/><circle cx="10.4" cy="13" r="1"/><circle cx="14" cy="16.2" r="1"/>',
    'career-direction': '<path d="M4.5 4v16"/><path d="M4.5 12h13"/><path d="m13 7 5 5-5 5"/>',

    // --- Projects: each glyph names the project's actual subject.
    'deep-learning-capstone': '<path d="M4 10v4M8 6.5v11M12 3.5v17M16 7.5v9M20 10.5v3"/>',
    'transformer-rl-agent': '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="8.5" cy="8.5" r="1.7"/><circle cx="15.5" cy="8.5" r="1.7"/><circle cx="8.5" cy="15.5" r="1.7"/><circle cx="15.5" cy="15.5" r="1.7"/>',
    'ai-personal-assistant': '<path d="M20 15.5a2.5 2.5 0 0 1-2.5 2.5H8l-4 3V6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v9.5z"/><path d="M12 7v5M9.5 9.5h5"/>',
    'house-prices': '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-4.5h5V20"/>',
    'facial-recognition': '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="10.5" r="2"/><path d="M8.6 16c.8-1.4 2-2.1 3.4-2.1s2.6.7 3.4 2.1"/>',
    'robot-localization': '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    'uninformed-informed-search': '<circle cx="5" cy="6" r="2.4"/><circle cx="19" cy="6" r="2.4"/><circle cx="12" cy="18" r="2.4"/><path d="M7.4 6h9.2M6.3 8.2l4.5 7.9M17.7 8.2l-4.5 7.9"/>',
    'senior-capstone': '<path d="M6 21V3.5"/><path d="M6 4.5h11l-2.5 3.5L17 11.5H6z"/>',

    // --- Skills
    'skills-ai-machine-learning': '<circle cx="4.5" cy="12" r="2"/><circle cx="19.5" cy="7" r="2"/><circle cx="19.5" cy="17" r="2"/><circle cx="12" cy="12" r="2.2"/><path d="M6.5 12h3.3M14 10.8l3.7-2.6M14 13.2l3.7 2.6"/>',
    'skills-data-science-mathematics': '<path d="M4 4v16h16"/><path d="m7.5 15.5 3.5-5 3 3 4.5-6.5"/>',
    'skills-software-engineering': '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    'skills-web-development': '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9.5h18"/><circle cx="6.5" cy="7" r=".7"/><circle cx="9" cy="7" r=".7"/>',
    'skills-academic-foundations': '<path d="M3 9.5 12 4.5l9 5"/><path d="M5.5 9.5V18M10 9.5V18M14 9.5V18M18.5 9.5V18"/><path d="M3.5 21h17"/>',

    // --- Personal
    'interests-and-values': '<path d="M12 20.5s-7.5-4.8-7.5-10a4.2 4.2 0 0 1 7.5-2.6 4.2 4.2 0 0 1 7.5 2.6c0 5.2-7.5 10-7.5 10z"/>',
    'autotelic-personality': '<path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5v4.5H16"/>',
    hobbies: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="15.5" r="3"/><path d="M9 18V5l12-2v12.5"/>',
    photos: '<path d="M3 8.5h3.5L8 6h8l1.5 2.5H21v11H3v-11z"/><circle cx="12" cy="13.5" r="3.5"/>',
    'contact-and-links': '<path d="M10.5 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7"/><path d="M13.5 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7"/>',

    // --- About this website
    'tech-stack': '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
    'query-flow': '<path d="M4 7.5h13"/><path d="m13.5 4 3.5 3.5-3.5 3.5"/><path d="M20 16.5H7"/><path d="M10.5 13 7 16.5l3.5 3.5"/>'
};

function svg(paths, size) {
    return '<svg class="chip-icon" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" '
        + 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
        + 'stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
}

// Inline SVG for a section, or '' when the id has no glyph.
export function sectionIcon(sectionId) {
    const paths = SECTION_ICON_PATHS[sectionId];
    return paths ? svg(paths, 16) : '';
}

// Glyph for any wiki page: its own override if it has one, else its section's.
export function pageIcon(pageId, sectionId, size = 17) {
    const paths = PAGE_ICON_PATHS[pageId] || SECTION_ICON_PATHS[sectionId];
    return paths ? svg(paths, size) : '';
}

// Prefix each element's existing label with its section glyph, wrapping the text so
// the icon and label can be spaced as a chip.
export function decorateChips(nodes) {
    for (const node of nodes) {
        const id = node.dataset.wikiId || node.dataset.sectionId;
        const icon = sectionIcon(id);
        if (!icon || node.querySelector('.chip-icon')) continue;
        const label = node.textContent.trim();
        // Narrow screens hide the label, so carry it on title/aria-label too.
        if (!node.title) node.title = label;
        node.setAttribute('aria-label', label);
        node.innerHTML = icon + '<span class="chip-label">' + label + '</span>';
    }
}
