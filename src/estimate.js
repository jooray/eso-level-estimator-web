// The parts that do not touch the page or the network.

// The bot ignores messages shorter than four characters, so "UFO" or "tea"
// never got an answer.
const MIN_LENGTH = 4;

export function prepareQuery(text) {
    const query = text.trim();
    if (!query) return '';
    return query.length < MIN_LENGTH ? `Concept: ${query}` : query;
}

// "Estimated eso level: 7 - ✨\nReasoning: ..." -> { level: 7, reasoning: "..." }
// The answer comes from a language model, so anything that does not fit is
// returned as plain text with no level.
export function parseReply(reply) {
    const text = reply.trim();
    const match = text.match(/eso level\W*?(\d+)(?![\d.,]*\d)/i);
    const level = match ? Number(match[1]) : NaN;
    if (!match || level > 10) return { level: null, reasoning: text };
    const marker = text.match(/\breasoning\W*?:[\s*]*/i);
    const rest = marker
        ? text.slice(marker.index + marker[0].length)
        : text.slice(match.index + match[0].length).replace(/^[^\p{L}\p{N}"'(]+/u, '');
    return { level, reasoning: rest.replace(/\*\*/g, '').trim() };
}
