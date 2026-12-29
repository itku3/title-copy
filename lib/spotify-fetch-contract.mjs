import * as cheerio from "cheerio";
import { parseSpotifyTrackUrl, readSpotifyLink } from "./spotify-track-url.mjs";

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

const SHORT_LINK_HOSTS = ["spotify.link", "spotify.app.link"];
const MAX_SHORT_LINK_HOPS = 5;

export function isSpotifyShortUrl(raw) {
  try {
    const { protocol, hostname } = new URL(raw);
    return protocol === "https:" && SHORT_LINK_HOSTS.includes(hostname);
  } catch {
    return false;
  }
}

/**
 * 단축 링크를 곡 주소로 푼다. Spotify 호스트 밖으로는 요청을 보내지 않는다.
 *
 * @param {string} url
 * @param {(url: string) => Promise<{ status: number, location?: string, body?: string }>} get
 *   리다이렉트를 따라가지 않는 요청 함수
 * @returns {Promise<string | null>}
 */
export async function resolveSpotifyShortLink(url, get) {
  let current = url;

  for (let hop = 0; hop < MAX_SHORT_LINK_HOPS; hop++) {
    const { status, location, body } = await get(current);

    if (status >= 300 && status < 400 && location) {
      const next = new URL(location, current).href;
      if (parseSpotifyTrackUrl(next)) return readSpotifyLink(next).url;
      if (!isSpotifyShortUrl(next)) return null;
      current = next;
      continue;
    }

    const found = status === 200 ? readSpotifyLink(body ?? "") : null;
    return found?.kind === "track" ? found.url : null;
  }

  return null;
}

/**
 * 조회할 수 없는 URL이면 오류 코드를, 곡 링크면 null을 반환한다.
 *
 * @param {string} raw
 * @returns {string | null}
 */
export function getSpotifyUrlError(raw) {
  if (parseSpotifyTrackUrl(raw) || isSpotifyShortUrl(raw)) return null;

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
