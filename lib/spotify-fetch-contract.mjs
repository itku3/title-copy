import * as cheerio from "cheerio";

export const ALLOWED_IMG_HOSTS = [
  "i.scdn.co",
  "mosaic.scdn.co",
  "lineup-images.scdn.co",
  "seeded-session-images.scdn.co",
  "image-cdn-ak.spotifycdn.com",
  "image-cdn-fa.spotifycdn.com",
];

export const PRIVATE_IP_PATTERN =
  /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.|0\.|169\.254\.|::1|fc|fd|fe80)/i;

function normalizeMetaContent(value) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function extractArtistFromDescription(description) {
  const normalized = normalizeMetaContent(description);
  if (!normalized) return null;

  const [artist] = normalized.split(/\s*[·•]\s*/);
  const trimmedArtist = artist?.trim();

  return trimmedArtist ? trimmedArtist : null;
}

export function isAllowedSpotifyUrl(raw) {
  let parsed;

  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;

  const host = parsed.hostname.toLowerCase();

  if (host !== "open.spotify.com") return false;
  if (PRIVATE_IP_PATTERN.test(host)) return false;

  return true;
}

export function sanitizeSpotifyImageUrl(raw) {
  if (!raw) return null;

  try {
    const parsed = new URL(raw);

    if (parsed.protocol !== "https:") return null;

    const host = parsed.hostname.toLowerCase();

    if (
      !ALLOWED_IMG_HOSTS.some(
        (allowed) => host === allowed || host.endsWith(`.${allowed}`)
      )
    ) {
      return null;
    }

    if (PRIVATE_IP_PATTERN.test(host)) return null;

    return raw;
  } catch {
    return null;
  }
}

export function parseSpotifyTrackHtml(html) {
  const $ = cheerio.load(html);
  const title = normalizeMetaContent($('meta[property="og:title"]').attr("content"));
  const artist = extractArtistFromDescription(
    $('meta[property="og:description"]').attr("content")
  );
  const imgURL = sanitizeSpotifyImageUrl(
    $('meta[property="og:image"]').attr("content")
  );

  if (!title || !artist) {
    return null;
  }

  return { title, artist, imgURL };
}

export function mapSpotifyFetchError(error) {
  if (error?.code === "ECONNABORTED") {
    return { status: 504, body: { error: "Request timed out" } };
  }

  if (error?.response?.status === 429) {
    return { status: 429, body: { error: "Rate limited by Spotify" } };
  }

  return { status: 500, body: { error: "Failed to fetch title" } };
}
