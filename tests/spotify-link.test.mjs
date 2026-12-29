import test from "node:test";
import assert from "node:assert/strict";

import { readSpotifyLink } from "../lib/spotify-track-url.mjs";
import {
  getSpotifyUrlError,
  resolveSpotifyShortLink,
} from "../lib/spotify-fetch-contract.mjs";

const TRACK = "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC";

test("finds a track link in the shapes people actually paste", () => {
  for (const text of [
    TRACK,
    `  ${TRACK}?si=abc  `,
    `이 노래 들어봐 ${TRACK} 좋더라`,
    `들어봐${TRACK}`,
    "open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    "http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    "spotify:track:4uLU6hMCjMI75M1A2tKUQC",
    "https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC",
    `(${TRACK})\nhttps://open.spotify.com/track/other`,
  ]) {
    assert.deepEqual(readSpotifyLink(text), { kind: "track", url: TRACK }, text);
  }
});

test("keeps the localized path so titles stay in the same language", () => {
  assert.equal(
    readSpotifyLink("https://open.spotify.com/intl-ko/track/abc?si=1").url,
    "https://open.spotify.com/intl-ko/track/abc"
  );
});

test("recognizes short links and other Spotify pages", () => {
  assert.deepEqual(readSpotifyLink("보내요 spotify.link/AbC-12_x"), {
    kind: "short",
    url: "https://spotify.link/AbC-12_x",
  });
  for (const text of [
    "https://open.spotify.com/album/123",
    "spotify:playlist:123",
    "https://open.spotify.com/",
  ]) {
    assert.deepEqual(readSpotifyLink(text), { kind: "other" }, text);
  }
});

test("ignores look-alike hosts and plain text", () => {
  for (const text of [
    "hello world",
    "https://open.spotify.com.evil.com/track/123",
    "https://evilopen.spotify.com/track/123",
    "https://notspotify.link/abc",
    "",
  ]) {
    assert.equal(readSpotifyLink(text), null, text);
  }
});

test("the server accepts https short links but nothing else new", () => {
  assert.equal(getSpotifyUrlError("https://spotify.link/abc"), null);
  assert.equal(getSpotifyUrlError("https://spotify.app.link/abc"), null);
  assert.equal(getSpotifyUrlError("http://spotify.link/abc"), "Invalid or disallowed URL");
  assert.equal(getSpotifyUrlError("spotify:track:123"), "Invalid or disallowed URL");
});

const respond = (map, seen = []) => async (url) => {
  seen.push(url);
  return map[url] ?? { status: 404 };
};

test("resolves a short link through redirects", async () => {
  const get = respond({
    "https://spotify.link/a": { status: 307, location: "https://spotify.app.link/b" },
    "https://spotify.app.link/b": { status: 302, location: `${TRACK}?si=1` },
  });
  assert.equal(await resolveSpotifyShortLink("https://spotify.link/a", get), TRACK);
});

test("reads the track link from a landing page", async () => {
  const get = respond({
    "https://spotify.link/a": { status: 200, body: `<a href="${TRACK}?si=1">open</a>` },
  });
  assert.equal(await resolveSpotifyShortLink("https://spotify.link/a", get), TRACK);
});

test("never follows a redirect off Spotify hosts", async () => {
  const seen = [];
  const get = respond(
    { "https://spotify.link/a": { status: 302, location: "https://127.0.0.1/admin" } },
    seen
  );
  assert.equal(await resolveSpotifyShortLink("https://spotify.link/a", get), null);
  assert.deepEqual(seen, ["https://spotify.link/a"]);
});

test("gives up on redirect loops and missing tracks", async () => {
  const loop = respond({
    "https://spotify.link/a": { status: 302, location: "https://spotify.link/a" },
  });
  assert.equal(await resolveSpotifyShortLink("https://spotify.link/a", loop), null);
  assert.equal(await resolveSpotifyShortLink("https://spotify.link/z", respond({})), null);
});
