import test from "node:test";
import assert from "node:assert/strict";

import {
  isAllowedSpotifyUrl,
  sanitizeSpotifyImageUrl,
  parseSpotifyTrackHtml,
  mapSpotifyFetchError,
} from "../lib/spotify-fetch-contract.mjs";

test("accepts only https Spotify track URLs on open.spotify.com", () => {
  assert.equal(
    isAllowedSpotifyUrl("https://open.spotify.com/track/123"),
    true
  );
  assert.equal(
    isAllowedSpotifyUrl("http://open.spotify.com/track/123"),
    false
  );
  assert.equal(
    isAllowedSpotifyUrl("https://example.com/track/123"),
    false
  );
});

test("sanitizes artwork URLs against the Spotify host allowlist", () => {
  assert.equal(
    sanitizeSpotifyImageUrl("https://i.scdn.co/image/abc"),
    "https://i.scdn.co/image/abc"
  );
  assert.equal(
    sanitizeSpotifyImageUrl("https://evil.example.com/image/abc"),
    null
  );
});

test("extracts title, artist, and artwork from supported markup", () => {
  const html = `
    <meta property="og:title" content="Song Title" />
    <meta property="og:description" content="Artist Name · Single" />
    <meta property="og:image" content="https://i.scdn.co/image/cover123" />
  `;

  assert.deepEqual(parseSpotifyTrackHtml(html), {
    title: "Song Title",
    artist: "Artist Name",
    imgURL: "https://i.scdn.co/image/cover123",
  });
});

test("returns null artwork when image URL is missing or disallowed", () => {
  const html = `
    <meta property="og:title" content="Song Title" />
    <meta property="og:description" content="Artist Name · Album" />
    <meta property="og:image" content="https://invalid.example.com/image/cover123" />
  `;

  assert.deepEqual(parseSpotifyTrackHtml(html), {
    title: "Song Title",
    artist: "Artist Name",
    imgURL: null,
  });
});

test("fails cleanly for unsupported markup missing required metadata", () => {
  const html = `
    <meta property="og:title" content="Song Title" />
  `;

  assert.equal(parseSpotifyTrackHtml(html), null);
});

test("maps timeout failures to 504", () => {
  assert.deepEqual(mapSpotifyFetchError({ code: "ECONNABORTED" }), {
    status: 504,
    body: { error: "Request timed out" },
  });
});

test("maps Spotify rate limiting to 429", () => {
  assert.deepEqual(mapSpotifyFetchError({ response: { status: 429 } }), {
    status: 429,
    body: { error: "Rate limited by Spotify" },
  });
});

test("maps unknown failures to 500", () => {
  assert.deepEqual(mapSpotifyFetchError({ response: { status: 500 } }), {
    status: 500,
    body: { error: "Failed to fetch title" },
  });
});
