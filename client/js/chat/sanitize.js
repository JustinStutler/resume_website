// js/chat/sanitize.js
// Make chat text safe to show. Visitor messages are plain text; assistant
// replies are markdown from a model, which can echo HTML or `javascript:` links
// (by accident or because a visitor asked it to), so the rendered HTML is
// reduced to an allow-list of formatting tags and safe links.

const ALLOWED_TAGS = new Set([
    'P', 'BR', 'HR', 'A', 'STRONG', 'B', 'EM', 'I', 'CODE', 'PRE',
    'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
    'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'DEL'
]);
// Removed together with everything inside them, never unwrapped into text.
const DROPPED_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT']);
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape text so it shows literally when placed in HTML. */
export function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, ch => HTML_ESCAPES[ch]);
}

/**
 * Decide where a link in an answer may point.
 * Returns { href, external } for an in-site hash route or an http(s)/mailto
 * URL, and null for anything else (javascript:, data:, relative paths...).
 */
export function safeLink(href, base) {
    if (typeof href !== 'string') return null;
    const trimmed = href.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('#')) return { href: trimmed, external: false };
    let url;
    try { url = new URL(trimmed); } catch { return null; }
    if (!SAFE_PROTOCOLS.has(url.protocol)) return null;
    const sameSite = Boolean(base) && url.origin === new URL(base).origin;
    return { href: url.href, external: url.protocol !== 'mailto:' && !sameSite };
}

function cleanNode(node, doc, base) {
    for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) continue; // text
        if (child.nodeType !== 1) { child.remove(); continue; } // comments etc.
        const tag = child.tagName.toUpperCase();
        if (DROPPED_TAGS.has(tag)) { child.remove(); continue; }
        cleanNode(child, doc, base);
        if (!ALLOWED_TAGS.has(tag)) { child.replaceWith(...child.childNodes); continue; }
        const href = tag === 'A' ? safeLink(child.getAttribute('href'), base) : null;
        for (const attr of [...child.attributes]) child.removeAttribute(attr.name);
        if (tag !== 'A') continue;
        if (!href) { child.replaceWith(...child.childNodes); continue; }
        child.setAttribute('href', href.href);
        // answers live in the chat dock: opening an outside link in this tab
        // would leave the site and lose the conversation
        if (href.external) {
            child.setAttribute('target', '_blank');
            child.setAttribute('rel', 'noopener noreferrer');
        }
    }
}

/** Reduce an HTML string to allowed tags and safe links. Needs a DOM. */
export function sanitizeHtml(html, doc = document, base = doc.baseURI) {
    const template = doc.createElement('template');
    template.innerHTML = html;
    cleanNode(template.content, doc, base);
    const holder = doc.createElement('div');
    holder.appendChild(template.content);
    return holder.innerHTML;
}
