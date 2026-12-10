// js/chat/stream.js
// Reads the chat server's step-by-step reply: one JSON object per line, sent as each step happens.

export const STREAM_TYPE = 'application/x-ndjson';

/**
 * Split received text into whole lines and the unfinished rest.
 * @param {string} buffer
 * @returns {{ lines: string[], rest: string }}
 */
export function splitLines(buffer) {
    const parts = buffer.split('\n');
    const rest = parts.pop();
    return { lines: parts.filter(line => line.trim()), rest };
}

function parseLine(line) {
    try {
        const event = JSON.parse(line);
        return event && typeof event === 'object' && typeof event.type === 'string' ? event : null;
    } catch {
        return null;
    }
}

/**
 * Hand each event to onEvent as it arrives, and return the last one (the answer or the error).
 * @param {Response} response
 * @param {(event: object) => void} onEvent
 * @returns {Promise<object|null>}
 */
export async function readEvents(response, onEvent) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let last = null;
    const take = lines => {
        for (const event of lines.map(parseLine).filter(Boolean)) {
            last = event;
            onEvent(event);
        }
    };
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const { lines, rest } = splitLines(buffer + decoder.decode(value, { stream: true }));
        buffer = rest;
        take(lines);
    }
    take(splitLines(buffer + decoder.decode() + '\n').lines);
    return last;
}

/** The rating address next to the ask address: https://host/ask -> https://host/rate */
export function rateUrl(askUrl) {
    return askUrl.replace(/\/ask$/, '/rate');
}
