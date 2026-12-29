import * as cheerio from "cheerio";
import { parseSpotifyTrackUrl } from "./spotify-track-url.mjs";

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

/**
 * 조회할 수 없는 URL이면 오류 코드를, 곡 링크면 null을 반환한다.
 *
 * @param {string} raw
 * @returns {string | null}
 */
export function getSpotifyUrlError(raw) {
  if (parseSpotifyTrackUrl(raw)) return null;

  try {
    const { protocol, hostname } = new URL(raw);
    if (protocol === "https:" && hostname === "open.spotify.com") {
      return "Not a track link";
    }
  } catch {}

  return "Invalid or disallowed URL";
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

  // Spotify는 없는 곡에 404를, 형식이 잘못된 곡 ID에 400을 반환한다
  if (error?.response?.status === 404 || error?.response?.status === 400) {
    return { status: 404, body: { error: "Track not found" } };
  }

  return { status: 500, body: { error: "Failed to fetch title" } };
}
