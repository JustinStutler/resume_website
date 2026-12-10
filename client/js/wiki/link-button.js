// Buttons for Resume, GitHub, LinkedIn and Email. Each wears its own color on the icon and edge only.
import { node } from './project-parts.js';

const ICONS = {
    github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M8 10.5V16.5M8 7.5v.01M12 16.5v-6M12 13a2.5 2.5 0 0 1 5 0v3.5"/>',
    // an envelope in mail colors: blue and green sides, red flap, yellow corner
    email: '<g stroke-width="2.6"><path stroke="#5E97F6" d="M4 18.5V8"/><path stroke="#4CB86A" d="M20 18.5V8"/><path stroke="#F0655A" d="m4 7 8 6.3L20 7"/><path stroke="#F7C544" d="m17.4 9 2.6-2v2.5"/></g>',
    resume: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>'
};

/**
 * @param {{ kind?: 'github'|'linkedin'|'email'|'resume', text: string, label?: string, href: string }} link
 * @returns {HTMLAnchorElement}
 */
export function buildLinkButton({ kind, text, label, href }) {
    const a = node('a', 'link-button' + (kind ? ' link-button-' + kind : ''));
    a.href = href;
    if (kind) a.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[kind] + '</svg>';
    a.append(node('span', '', text));
    if (label) { a.setAttribute('aria-label', label); a.title = label; }
    if (/^https?:|^pdfs\//.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
}
