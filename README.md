# word-frequency-b36d0636

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Totoiswanto23/word-frequency-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Totoiswanto23/word-frequency-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Top-10 word frequency over lowercase ASCII text in Node, counted in one byte scan with no per-word string allocation: words up to 4 letters index a direct counter array by their base-27 code, words of 5–11 letters key a custom open-addressing hash table by the same code (exact in a double), and longer words use a second table keyed by length plus their packed last 11 letters, confirmed by an exact backwards byte comparison — no word is ever counted by hash alone. Output is count descending, then word ascending.

## Run it

```sh
node main.ts < sample.txt
```

In grading it reads the single file in `/input` (or `$MAKEFUN_INPUT_DIR`) and writes the top 10 `<word> <count>` lines to the matching file in `/output` (or `$MAKEFUN_OUTPUT_DIR`); with no input file present it falls back to stdin/stdout.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r011v8ch&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
