// Letter Stakes: the seeded random source and the tile bag.
// One mulberry32 stream drives every deal, so a seed always deals the same
// tiles: screenshots are reproducible and a game can be replayed.

import { BAG_COUNTS } from './words.js';

/** A small deterministic PRNG (mulberry32). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled bag of letter tiles, drawn from in order. */
export class TileBag {
  constructor(rng) {
    this.tiles = [];
    for (const [letter, count] of Object.entries(BAG_COUNTS)) {
      for (let i = 0; i < count; i += 1) this.tiles.push(letter);
    }
    for (let i = this.tiles.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [this.tiles[i], this.tiles[j]] = [this.tiles[j], this.tiles[i]];
    }
    this.drawn = 0;
  }

  draw() {
    if (this.drawn >= this.tiles.length) return null;
    return this.tiles[this.drawn++];
  }

  remaining() {
    return this.tiles.length - this.drawn;
  }
}
