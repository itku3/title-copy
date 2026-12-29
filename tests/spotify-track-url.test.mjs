import test from "node:test";
import assert from "node:assert/strict";

import { parseSpotifyTrackUrl } from "../lib/spotify-track-url.mjs";

const TRACK = "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC";

test("returns the URL for track links, trimmed", () => {
  assert.equal(parseSpotifyTrackUrl(TRACK), TRACK);
  assert.equal(parseSpotifyTrackUrl(`  ${TRACK}\n`), TRACK);
});

test("accepts localized paths and share parameters", () => {
  const localized =
    "https://open.spotify.com/intl-ko/track/6OB0cUj3ds3MWqgMtcM4Lq?si=5d73542582c24130";
  assert.equal(parseSpotifyTrackUrl(localized), localized);
});

test("rejects other Spotify pages, other hosts and plain text", () => {
  for (const value of [
    "https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy",
    "https://open.spotify.com/track/",
    "http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    "https://open.spotify.com.evil.com/track/4uLU6hMCjMI75M1A2tKUQC",
    "Never Gonna Give You Up",
    "",
  ]) {
    assert.equal(parseSpotifyTrackUrl(value), null, value);
  }
});
