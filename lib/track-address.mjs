/**
 * 결과 화면의 주소(?track=...)와 Spotify 곡 URL을 서로 바꾼다.
 * 주소의 값은 누구나 고칠 수 있으므로 정해진 형식만 받는다.
 */
const TRACK_PARAM = /^(?:(intl-[a-z-]+)\/)?([A-Za-z0-9]+)$/i;
const TRACK_URL = /^https:\/\/open\.spotify\.com\/(?:(intl-[a-z-]+)\/)?track\/([A-Za-z0-9]+)/i;

/** @param {string} trackUrl @returns {string} 첫 화면 기준의 경로 */
export function toAddress(trackUrl) {
  const match = TRACK_URL.exec(trackUrl);
  if (!match) return "/";

  const [, locale, id] = match;
  return `/?track=${locale ? `${locale}/` : ""}${id}`;
}

/** @param {string} search location.search @returns {string | null} */
export function fromAddress(search) {
  const match = TRACK_PARAM.exec(new URLSearchParams(search).get("track") ?? "");
  if (!match) return null;

  const [, locale, id] = match;
  return `https://open.spotify.com/${locale ? `${locale}/` : ""}track/${id}`;
}
