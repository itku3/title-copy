import test from "node:test";
import assert from "node:assert/strict";

import {
  getSpotifyUrlError,
  sanitizeSpotifyImageUrl,
  parseSpotifyTrackHtml,
  mapSpotifyFetchError,
} from "../lib/spotify-fetch-contract.mjs";

test("accepts Spotify track links", () => {
  assert.equal(getSpotifyUrlError("https://open.spotify.com/track/123"), null);
  assert.equal(
    getSpotifyUrlError("https://open.spotify.com/intl-ko/track/123?si=abc"),
    null
  );
});

test("reports Spotify links that are not tracks separately", () => {
  for (const path of ["album/123", "playlist/123", "artist/123", "intl-ko/album/123", "track/", ""]) {
    assert.equal(
      getSpotifyUrlError(`https://open.spotify.com/${path}`),
      "Not a track link",
      path
    );
  }
});

test("rejects insecure, foreign and malformed URLs", () => {
  for (const url of [
    "http://open.spotify.com/track/123",
    "https://example.com/track/123",
    "https://open.spotify.com.evil.com/track/123",
    "https://evil.com/?u=https://open.spotify.com/track/123",
    "https://127.0.0.1/track/123",
    "not a url",
  ]) {
    assert.equal(getSpotifyUrlError(url), "Invalid or disallowed URL", url);
  }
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

test("maps missing tracks to 404", () => {
  for (const status of [400, 404]) {
    assert.deepEqual(mapSpotifyFetchError({ response: { status } }), {
      status: 404,
      body: { error: "Track not found" },
    });
  }
});

test("maps unknown failures to 500", () => {
  assert.deepEqual(mapSpotifyFetchError({ response: { status: 500 } }), {
    status: 500,
    body: { error: "Failed to fetch title" },
  });
});
