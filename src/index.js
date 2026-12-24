import { SimplePool } from 'nostr-tools/pool';
import { generateSecretKey, getPublicKey, finalizeEvent } from 'nostr-tools';
import { encrypt, decrypt } from 'nostr-tools/nip04';
import { prepareQuery, parseReply } from './estimate.js';

/* global VERSION */

const RECIPIENT_PUBLIC_KEY = '14b7f1bda4e64f93136145e26229c406fd1b60f0f0158e74a36f40c1ff5d7171';

// The bot reads relay.primal.net and relay.snort.social; see README before changing.
const RELAYS = [
    'wss://nos.lol',
    'wss://relay.primal.net',
    'wss://relay.snort.social',
    'wss://nostr.mom'
];

const LEVELS = ['🔢', '🧪', '📈', '👓', '💡', '🌿', '🌈', '✨', '🏛️', '🔮', '👽'];
const WAITING_EMOJIS = ['🧠', '🌌', '🕺🏼', '💡', '⚛️', '🍵', '🍄', '☀️', '🌗'];

// The bot looks at its relays every ten seconds and then has to think.
const ANSWER_TIMEOUT = 120000;

const pool = new SimplePool();
const $ = (id) => document.getElementById(id);

let busy = false;

// Send one question and wait for its answer. Every question gets its own key, so
// a late answer to an earlier one cannot be mistaken for the answer to this one.
async function ask(query) {
    const secretKey = generateSecretKey();
    const publicKey = getPublicKey(secretKey);
    const event = finalizeEvent({
        created_at: Math.floor(Date.now() / 1000),
        kind: 4, // direct message
        tags: [['p', RECIPIENT_PUBLIC_KEY]],
        content: await encrypt(secretKey, RECIPIENT_PUBLIC_KEY, query)
    }, secretKey);

    let subscription;
    let timer;
    try {
        return await new Promise((resolve, reject) => {
            timer = setTimeout(() => reject(new Error('no-answer')), ANSWER_TIMEOUT);
            subscription = pool.subscribeMany(RELAYS, [{
                authors: [RECIPIENT_PUBLIC_KEY], kinds: [4], '#p': [publicKey]
            }], {
                onevent: (reply) => {
                    decrypt(secretKey, RECIPIENT_PUBLIC_KEY, reply.content).then(resolve, reject);
                }
            });
            Promise.any(pool.publish(RELAYS, event)).catch(() => reject(new Error('no-relay')));
        });
    } finally {
        clearTimeout(timer);
        if (subscription) subscription.close();
    }
}

function setBusy(value) {
    busy = value;
    $('messageInput').readOnly = value;
    $('sendButton').disabled = value;
    $('sendButton').textContent = value
        ? 'Telepathic (Nostr) communication initiated'
        : 'Estimate eso level!';
    $('scale').classList.toggle('searching', value);
    document.querySelectorAll('#examples button').forEach((b) => { b.disabled = value; });
}

function showLevel(level) {
    document.querySelectorAll('#scale li').forEach((li, i) => {
        li.classList.toggle('hit', i === level);
        if (i === level) li.setAttribute('aria-current', 'true');
        else li.removeAttribute('aria-current');
    });
    $('scale').classList.toggle('rated', level !== null);
}

function show({ verdict = '', text = '', failed = false, share = null }) {
    $('responseArea').hidden = false;
    $('responseArea').classList.toggle('failed', failed);
    $('verdict').textContent = verdict;
    $('verdict').hidden = !verdict;
    $('reasoning').textContent = text;
    $('shareButton').hidden = !share;
    $('shareButton').onclick = share;
}

async function share(concept, level) {
    const text = `Eso level of "${concept}": ${level} of 10 ${LEVELS[level]}`;
    const url = 'https://juraj.bednar.io/esolevel';
    if (navigator.share) {
        await navigator.share({ text, url }).catch(() => {}); // closing the sheet is not an error
        return;
    }
    try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        $('shareButton').textContent = 'Copied';
    } catch (error) {
        $('shareButton').textContent = 'Could not copy';
    }
    setTimeout(() => { $('shareButton').textContent = 'Share the verdict'; }, 2000);
}

async function estimate() {
    const concept = $('messageInput').value.trim();
    if (busy) return;
    if (!concept) {
        $('messageInput').focus();
        return;
    }

    setBusy(true);
    showLevel(null);
    show({ text: 'Connecting to higher intelligence...' });
    const waiting = setInterval(() => {
        $('reasoning').textContent += ` ${WAITING_EMOJIS[Math.floor(Math.random() * WAITING_EMOJIS.length)]}`;
    }, 1000);

    try {
        const { level, reasoning } = parseReply(await ask(prepareQuery(concept)));
        showLevel(level);
        show({
            verdict: level === null ? '' : `${LEVELS[level]} Eso level ${level}`,
            text: reasoning,
            share: level === null ? null : () => share(concept, level)
        });
    } catch (error) {
        console.error('Estimate failed:', error);
        show({
            failed: true,
            text: error.message === 'no-relay'
                ? 'No Nostr relay took the question. Check your connection and try again.'
                : 'Higher intelligence is not answering right now. It may be meditating. Try again in a while.'
        });
    } finally {
        clearInterval(waiting);
        setBusy(false);
    }
}

// Load a newer version when there is one, but never under somebody's hands: right
// away on an untouched page, otherwise after ten quiet minutes. Text that was
// typed and not sent comes back after the reload.
const QUIET = 10 * 60 * 1000;
let lastTouch = 0;

function mayReload() {
    if (busy) return false;
    const untouched = !$('messageInput').value && $('responseArea').hidden;
    return untouched || Date.now() - lastTouch > QUIET;
}

async function checkVersion() {
    if (!mayReload()) return;
    try {
        const response = await fetch('dist/version.json', { cache: 'no-store' });
        const { version } = await response.json();
        if (version === VERSION || sessionStorage.getItem('reloadedFor') === version) return;
        if (!mayReload()) return; // somebody started while we were asking
        sessionStorage.setItem('reloadedFor', version);
        sessionStorage.setItem('unsent', $('responseArea').hidden ? $('messageInput').value : '');
        location.reload();
    } catch (error) {
        // offline, or not deployed with a version file: keep the page that works
    }
}

$('form').addEventListener('submit', (event) => {
    event.preventDefault();
    estimate();
});
$('messageInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        estimate();
    }
});
$('examples').addEventListener('click', (event) => {
    if (event.target.tagName !== 'BUTTON') return;
    $('messageInput').value = event.target.textContent;
    estimate();
});
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkVersion();
});
['input', 'pointerdown', 'keydown', 'scroll'].forEach((type) => {
    document.addEventListener(type, () => { lastTouch = Date.now(); }, { passive: true });
});
setInterval(checkVersion, 15 * 60 * 1000);
try {
    if (!$('messageInput').value) $('messageInput').value = sessionStorage.getItem('unsent') || '';
    sessionStorage.removeItem('unsent');
} catch (error) {
    // storage is blocked: nothing was saved either
}
checkVersion();
