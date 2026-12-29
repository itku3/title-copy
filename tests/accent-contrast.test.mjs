import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { adjustColorForTheme } from "../lib/color-extractor.ts";

// 구현의 계산식과 상수를 재사용하지 않고 globals.css의 실제 토큰으로 확인한다
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

function readTokens(selector) {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  const tokens = {};
  for (const [, name, h, s, l] of block.matchAll(/--([\w-]+): (\d+) (\d+)% (\d+)%;/g)) {
    tokens[name] = toRgb({ h: +h, s: +s, l: +l });
  }
  return tokens;
}

function toRgb({ h, s, l }) {
  const c = (1 - Math.abs((2 * l) / 100 - 1)) * (s / 100);
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l / 100 - c / 2;
  const sector = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]];
  return sector[Math.floor(h / 60) % 6].map((v) => v + m);
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

const tint = (accent, surface) => surface.map((v, i) => v * 0.9 + accent[i] * 0.1);

function assertReadable(accent, tokens, label) {
  const pairs = {
    "button text": [tokens["accent-foreground"], accent],
    "text on background": [accent, tokens.background],
    "text on card": [accent, tokens.card],
    "text on tinted background": [accent, tint(accent, tokens.background)],
    "text on tinted card": [accent, tint(accent, tokens.card)],
  };
  for (const [name, [a, b]] of Object.entries(pairs)) {
    const ratio = contrast(a, b);
    assert.ok(ratio >= 4.5, `${label}: ${name} ${ratio.toFixed(2)}`);
  }
}

for (const [theme, selector] of [["dark", ":root"], ["light", "html.light"]]) {
  const tokens = readTokens(selector);

  test(`${theme}: default palette meets 4.5:1`, () => {
    assertReadable(tokens.accent, tokens, theme);
    for (const surface of ["background", "card", "muted"]) {
      const ratio = contrast(tokens["muted-foreground"], tokens[surface]);
      assert.ok(ratio >= 4.5, `muted-foreground on ${surface} ${ratio.toFixed(2)}`);
    }
    for (const status of ["success", "destructive"]) {
      const ratio = contrast(tokens[status], tokens.card);
      assert.ok(ratio >= 3, `${status} icon on card ${ratio.toFixed(2)}`);
    }
  });

  test(`${theme}: every album color meets 4.5:1 and keeps its hue`, () => {
    for (let h = 0; h <= 360; h += 5) {
      for (const s of [15, 40, 70, 100]) {
        for (const l of [10, 30, 50, 70, 90]) {
          const adjusted = adjustColorForTheme({ h, s, l }, theme === "dark");
          assert.equal(adjusted.h, h);
          assertReadable(toRgb(adjusted), tokens, `${theme} hsl(${h} ${s}% ${l}%)`);
        }
      }
    }
  });
}
