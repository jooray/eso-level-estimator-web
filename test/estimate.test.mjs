import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareQuery, parseReply } from '../src/estimate.js';

test('short concepts are padded, because the bot ignores them', () => {
    assert.equal(prepareQuery('UFO'), 'Concept: UFO');
    assert.equal(prepareQuery('  tea '), 'Concept: tea');
    assert.equal(prepareQuery('reiki'), 'reiki');
    assert.equal(prepareQuery('  \n'), '');
});

test('the usual answer', () => {
    assert.deepEqual(parseReply('Estimated eso level: 7 - ✨\nReasoning: It works with energy.'),
        { level: 7, reasoning: 'It works with energy.' });
    assert.deepEqual(parseReply('Estimated eso level: 10 - 👽 Reasoning: Wormholes.\n\nMany.'),
        { level: 10, reasoning: 'Wormholes.\n\nMany.' });
});

test('markdown and a missing reasoning label', () => {
    assert.deepEqual(parseReply('**Estimated eso level: 0 - 🔢**\n\n**Reasoning:** Follows from axioms.'),
        { level: 0, reasoning: 'Follows from axioms.' });
    assert.deepEqual(parseReply('Estimated eso level: 4 - 💡 Money made of math.'),
        { level: 4, reasoning: 'Money made of math.' });
});

test('an answer without a usable level is shown as it came', () => {
    for (const reply of ['I cannot rate that.', 'Estimated eso level: 11 - ?', 'Estimated eso level: 7.5']) {
        assert.deepEqual(parseReply(reply), { level: null, reasoning: reply });
    }
});

test('the page loads the bundle of this version', () => {
    const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
    const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    assert.ok(page.includes(`dist/bundle.js?v=${version}"`));
});

test('the reasoning keeps its first letter, quote or bracket', () => {
    for (const reasoning of ['Šamanizmus je starý', 'Это не наука', '"Energy" is vague', '(Mostly) belief']) {
        const reply = `**Estimated eso level:** 9 - 🔮\n\n**Reasoning:** ${reasoning}`;
        assert.equal(parseReply(reply).reasoning, reasoning);
    }
});
