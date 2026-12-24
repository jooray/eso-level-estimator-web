# eso-level-estimator-web

Use it [online](https://juraj.bednar.io/esolevel)

<img src="img/central-banking-8.png" alt="The page rates central banking at eso level 8 of 10" width="300">

<!-- jooray-links:start -->
### More from me

**Related projects**

- [nalgorithm](https://github.com/jooray/nalgorithm): rank your Nostr timeline by what matters to you, using an LLM
- [rag-backend](https://github.com/jooray/rag-backend): a simple backend with a RAG pipeline

**Full project showcase:** [Eso Level Estimator 8000 in my project showcase](https://juraj.bednar.io/showcase/#AI-01), or [all my projects](https://juraj.bednar.io/showcase/).

I write about building things on [my blog](https://juraj.bednar.io/en/blog-en/). I also wrote a cypherpunk novel, [Tamers of Entropy](https://tamersofentropy.net/), and there is a [trailer](https://tamersofentropy.net/#trailer).
<!-- jooray-links:end -->

## Build

```bash
npm ci
npm test
npm run build
```

This writes `dist/bundle.js` and `dist/version.json`. Deploy `index.html`, `manifest.json`, `img/`
and `dist/`. For a new version, change it in `package.json` and in the `bundle.js?v=` address in
`index.html` (a test compares them); open pages look for it every 15 minutes and load it when nobody has touched them for ten.

Then serve over http(s), if you use [my dotfiles](https://github.com/jooray/dotfiles), you can just run "server 8000" in this directory.

## How it works

For every question the page creates a random Nostr identity and sends a DM to a backend bot powered by [nostr-ai-bot](https://github.com/jooray/nostr-ai-bot).
Then it waits for the reply to that identity and displays it. The bot looks for new questions every ten seconds, so an
answer takes about half a minute.

The page and the bot only meet on relays that both of them use. The list is in `src/index.js`.

## Goal

The goal of this project is to see if Nostr can be a backend to a simple text based web app.

Also, we need to make this universe way more intelligent than it is 👽

## Not satisfied with the resulting eso level?

Unfortunately, the eso level estimator is always right. You need to look into the mirror and
meditate on why you are mistaken.

Have fun!
