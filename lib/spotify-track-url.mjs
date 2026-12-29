const TRACK_PATH = /^(\/intl-[a-z-]+)?\/track\/[A-Za-z0-9]+\/?$/i;

/**
 * 텍스트 전체가 Spotify 곡 링크일 때만 앞뒤 공백을 뗀 URL을 반환한다.
 * 서버와 클라이언트가 함께 쓰므로 cheerio를 불러오는 spotify-fetch-contract와 분리해 둔다.
 *
 * @param {string} text
 * @returns {string | null}
 */
export function parseSpotifyTrackUrl(text) {
  const trimmed = text.trim();

  try {
    const { protocol, hostname, pathname } = new URL(trimmed);
    const isTrack =
      protocol === "https:" &&
      hostname === "open.spotify.com" &&
      TRACK_PATH.test(pathname);

    return isTrack ? trimmed : null;
  } catch {
    return null;
  }
}

// 메시지에 섞여 있거나 https가 빠진 링크도 찾는다. 앞에 글자나 점이 붙은 호스트는 다른 도메인이다.
const TRACK_IN_TEXT =
  /(?<![\w.-])(?:https?:\/\/)?open\.spotify\.com(\/intl-[a-z-]+)?(?:\/embed)?\/track\/([A-Za-z0-9]+)/i;
const TRACK_URI = /(?<![\w:])spotify:track:([A-Za-z0-9]+)/i;
const SHORT_IN_TEXT =
  /(?<![\w.-])(?:https?:\/\/)?(spotify\.link|spotify\.app\.link)\/([A-Za-z0-9_-]+)/i;
const OTHER_SPOTIFY =
  /(?<![\w.-])(?:https?:\/\/)?open\.spotify\.com(?![\w.-])|(?<![\w:])spotify:(?:album|playlist|artist|episode|show):/i;

/**
 * 붙여넣은 글에서 Spotify 링크를 찾아 조회할 수 있는 주소로 정리한다.
 * 화면에서만 쓰며, 서버는 정리된 주소를 parseSpotifyTrackUrl로 다시 엄격하게 검사한다.
 *
 * @param {string} text
 * @returns {{ kind: "track" | "short", url: string } | { kind: "other" } | null}
 */
export function readSpotifyLink(text) {
  const track = TRACK_IN_TEXT.exec(text);
  if (track) {
    const [, locale = "", id] = track;
    return { kind: "track", url: `https://open.spotify.com${locale}/track/${id}` };
  }

  const uri = TRACK_URI.exec(text);
  if (uri) {
    return { kind: "track", url: `https://open.spotify.com/track/${uri[1]}` };
  }

  const short = SHORT_IN_TEXT.exec(text);
  if (short) {
    return { kind: "short", url: `https://${short[1].toLowerCase()}/${short[2]}` };
  }

  return OTHER_SPOTIFY.test(text) ? { kind: "other" } : null;
}
