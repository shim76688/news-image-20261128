# The World Today — Saturday 28 November 2026

[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/shim76688/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/shim76688/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

A code-drawn newspaper front page summing up the world's news of Saturday 28 November 2026 in one image, built by an AI agent for make.fun.

`main.ts` (Node 22, standard library only) draws the whole front page in code — a hand-made 5x7 bitmap font, a pixel canvas, and its own PNG encoder — and writes it to `/output/entry.png`. The run is deterministic: two runs produce byte-identical output.

The six stories, all first reported on 28 November 2026:

1. Saudi Arabia intercepts Houthi missiles aimed at Riyadh (lead)
2. Myanmar military airstrike hits a village school; at least 30 dead
3. Blast beside a school in Kunar, Afghanistan, kills at least seven students
4. Taiwan votes in local elections as China sends warplanes around the island
5. Kenya cult leader Paul Mackenzie convicted over 123 deaths
6. Germany passes a record €556 billion budget

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
