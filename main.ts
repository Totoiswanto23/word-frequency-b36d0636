// Fastest Top-10 Word Frequency Sprint in Node.
//
// One byte scan over the whole input. Words are lowercase a-z separated by
// whitespace (space/tab/CR/LF), so any byte below 'a' is a separator.
//
// Counting without allocating a string per word:
//  - Words of up to 4 letters: packed base-27 code (a=1..z=26) indexes a
//    direct Int32Array counter. Base-27 codes are unique across lengths
//    (the smallest code of length L exceeds the largest of length L-1).
//  - Words of 5..11 letters: the same base-27 code fits exactly in a
//    double (27^11 < 2^53) and keys a custom open-addressing hash table
//    (Float64Array keys, Int32Array counts), grown at 70% load.
//  - Longer words: a second open-addressing table keyed by length plus
//    the packed last 11 letters, storing the first occurrence's offset;
//    candidates are confirmed by an exact byte comparison that runs
//    backwards, so words sharing a long prefix differ early. No word is
//    ever counted by hash alone.
//
// Selection keeps only the current top 10 (count descending, then word
// ascending); words are decoded from their codes only when their count
// can reach the top 10.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let raw;
let outPath = null;
try {
  const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
  if (!name) throw new Error('no input file');
  raw = readFileSync(inDir + '/' + name);
  outPath = outDir + '/' + name.slice(0, -3) + '.out';
} catch {
  raw = readFileSync(0); // sample check: stdin -> stdout
}
const buf = new Uint8Array(raw.buffer, raw.byteOffset, raw.length);
const n = buf.length;

// Direct counters for short words (codes below 27^directLen). On a small
// input the 4-letter table's zeroing would cost more than it saves, so
// only words of up to 3 letters go direct there.
const directLen = n < 131072 ? 3 : 4;
const direct = new Int32Array(directLen === 4 ? 531441 : 19683);
const dcodes = [];

// Hash table for words of 5..11 letters.
let cap = 1024;
while (cap < n / 64) cap <<= 1;
let mask = cap - 1;
let shift = 32 - Math.log2(cap);
let keys = new Float64Array(cap);
let cnts = new Int32Array(cap);
const tidx = [];
let tdistinct = 0;

// Hash table for words longer than 11 letters.
let lcap = 1024;
let lmask = lcap - 1;
let lshift = 32 - Math.log2(lcap);
let loff = new Int32Array(lcap).fill(-1);
let llen = new Int32Array(lcap);
let lcnt = new Int32Array(lcap);
let lkey = new Float64Array(lcap);
const lidx = [];
let ldistinct = 0;

function growTable() {
  const ok = keys, oc = cnts, ocap = cap;
  cap <<= 1; mask = cap - 1; shift = 32 - Math.log2(cap);
  keys = new Float64Array(cap); cnts = new Int32Array(cap); tidx.length = 0;
  for (let j = 0; j < ocap; j++) {
    const code = ok[j];
    if (!code) continue;
    let idx = (Math.imul(code | 0, 2654435761) >>> shift) & mask;
    while (keys[idx] !== 0) idx = (idx + 1) & mask;
    keys[idx] = code; cnts[idx] = oc[j]; tidx.push(idx);
  }
}

function growLong() {
  const oo = loff, ol = llen, oc = lcnt, ok = lkey, ocap = lcap;
  lcap <<= 1; lmask = lcap - 1; lshift = 32 - Math.log2(lcap);
  loff = new Int32Array(lcap).fill(-1); llen = new Int32Array(lcap);
  lcnt = new Int32Array(lcap); lkey = new Float64Array(lcap); lidx.length = 0;
  for (let j = 0; j < ocap; j++) {
    if (oo[j] < 0) continue;
    let idx = (Math.imul((ok[j] | 0) ^ ol[j], 2654435761) >>> lshift) & lmask;
    while (loff[idx] >= 0) idx = (idx + 1) & lmask;
    loff[idx] = oo[j]; llen[idx] = ol[j]; lcnt[idx] = oc[j]; lkey[idx] = ok[j];
    lidx.push(idx);
  }
}

function flush(start, len, code) {
  if (len <= directLen) {
    if (direct[code] === 0) dcodes.push(code);
    direct[code]++;
    return;
  }
  if (len <= 11) {
    let idx = (Math.imul(code | 0, 2654435761) >>> shift) & mask;
    for (;;) {
      const k = keys[idx];
      if (k === 0) { keys[idx] = code; cnts[idx] = 1; tidx.push(idx); tdistinct++; break; }
      if (k === code) { cnts[idx]++; break; }
      idx = (idx + 1) & mask;
    }
    if (tdistinct * 10 > cap * 7) growTable();
    return;
  }
  let suf = 0;
  for (let j = start + len - 11; j < start + len; j++) suf = suf * 27 + (buf[j] - 96);
  let idx = (Math.imul((suf | 0) ^ len, 2654435761) >>> lshift) & lmask;
  for (;;) {
    const o = loff[idx];
    if (o < 0) {
      loff[idx] = start; llen[idx] = len; lcnt[idx] = 1; lkey[idx] = suf;
      lidx.push(idx); ldistinct++;
      break;
    }
    if (llen[idx] === len && lkey[idx] === suf) {
      let same = true;
      for (let j = len - 12; j >= 0; j--) {
        if (buf[o + j] !== buf[start + j]) { same = false; break; }
      }
      if (same) { lcnt[idx]++; break; }
    }
    idx = (idx + 1) & lmask;
  }
  if (ldistinct * 10 > lcap * 7) growLong();
}

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97) { i++; continue; }
  const start = i;
  let code = 0;
  while (i < n && (c = buf[i]) >= 97) { code = code * 27 + (c - 96); i++; }
  flush(start, i - start, code);
}

function decode(code) {
  let s = '';
  while (code > 0) {
    const v = code % 27;
    s = String.fromCharCode(96 + v) + s;
    code = (code - v) / 27;
  }
  return s;
}

const top = []; // [count, word], count desc then word asc, at most 10
function consider(cnt, word) {
  if (top.length === 10 && cnt < top[9][0]) return;
  if (top.length === 10 && cnt === top[9][0] && word >= top[9][1]) return;
  let j = top.length < 10 ? top.length : 9;
  while (j > 0 && (top[j - 1][0] < cnt || (top[j - 1][0] === cnt && top[j - 1][1] > word))) {
    top[j] = top[j - 1];
    j--;
  }
  top[j] = [cnt, word];
  if (top.length > 10) top.length = 10;
}

for (const code of dcodes) {
  const cnt = direct[code];
  if (top.length < 10 || cnt >= top[9][0]) consider(cnt, decode(code));
}
for (const idx of tidx) {
  const cnt = cnts[idx];
  if (top.length < 10 || cnt >= top[9][0]) consider(cnt, decode(keys[idx]));
}
for (const idx of lidx) {
  const cnt = lcnt[idx];
  if (top.length < 10 || cnt >= top[9][0]) {
    consider(cnt, Buffer.from(buf.buffer, buf.byteOffset + loff[idx], llen[idx]).toString('latin1'));
  }
}

const out = top.map((e) => e[1] + ' ' + e[0]).join('\n') + (top.length ? '\n' : '');
if (outPath) writeFileSync(outPath, out);
else process.stdout.write(out);
