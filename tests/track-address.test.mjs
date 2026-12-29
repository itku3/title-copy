import test from "node:test";
import assert from "node:assert/strict";

import { fromAddress, toAddress } from "../lib/track-address.mjs";

test("round-trips a track URL, keeping the localized path", () => {
  for (const url of [
    "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    "https://open.spotify.com/intl-ko/track/abc",
  ]) {
    assert.equal(fromAddress(toAddress(url).slice(1)), url);
  }
});

test("ignores anything that is not a track id", () => {
  for (const search of [
    "",
    "?track=",
    "?track=../album/1",
    "?track=https://evil.com",
    "?track=abc/def",
    "?other=abc",
  ]) {
    assert.equal(fromAddress(search), null, search);
  }
  assert.equal(toAddress("https://spotify.link/a"), "/");
});
