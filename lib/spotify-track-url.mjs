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
