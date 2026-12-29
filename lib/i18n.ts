export type Locale = "en" | "ko" | "ja";

export const translations = {
  en: {
    title: "Spotify Copy",
    subtitle: "Copy song info with one click",
    metadataDescription:
      "Paste a Spotify track URL to copy the song title and artist in one click.",
    placeholder: "Enter Spotify URL",
    search: "Search",
    history: "History",
    copyAll: "Copy All",
    song: "Title",
    artist: "Artist",
    all: "All",
    copied: "Copied",
    allInfo: "All Info",
    errorOccurred: "Error occurred",
    requestFailed: "Request failed",
    networkError: "A network error occurred.",
    light: "Light",
    dark: "Dark",
    switchToLightMode: "Switch to light mode",
    switchToDarkMode: "Switch to dark mode",
    selectLanguage: "Select language",
    languageMenu: "Language",
    nowPlaying: "Now Playing",
    albumArt: "album art",
    ogBadgePasteUrl: "Paste Spotify URL",
    ogBadgeCopyTitleArtist: "Copy Title & Artist",
    ogBadgeRecentHistory: "Recent History",
    backToSearch: "Back to search",
    clearHistory: "Clear history",
    clearHistoryConfirm: "Clear your recent history?",
    historySaveFailed: "Could not save history.",
    searchLoading: "Searching…",
    invalidSpotifyUrl: "Enter a valid Spotify URL.",
    unexpectedContentType: "Spotify returned an unsupported response.",
    unableToFetchSongDetails: "Could not extract the song details.",
    requestTimedOut: "The request timed out.",
    rateLimitedBySpotify: "Spotify is rate limiting requests right now.",
    failedToFetchTitle: "Could not fetch the song details.",
  },
  ko: {
    title: "Spotify Copy",
    subtitle: "클릭 한 번으로 곡 정보 복사",
    metadataDescription:
      "Spotify 트랙 URL을 붙여넣고 곡명과 아티스트를 클릭 한 번으로 복사하세요.",
    placeholder: "Spotify URL을 입력하세요",
    search: "검색",
    history: "기록",
    copyAll: "전체 복사",
    song: "곡명",
    artist: "아티스트",
    all: "전체",
    copied: "복사됨",
    allInfo: "전체 정보",
    errorOccurred: "오류 발생",
    requestFailed: "요청 실패",
    networkError: "네트워크 오류가 발생했습니다.",
    light: "라이트",
    dark: "다크",
    switchToLightMode: "라이트 모드로 전환",
    switchToDarkMode: "다크 모드로 전환",
    selectLanguage: "언어 선택",
    languageMenu: "언어",
    nowPlaying: "지금 재생 중",
    albumArt: "앨범 아트",
    ogBadgePasteUrl: "Spotify URL 붙여넣기",
    ogBadgeCopyTitleArtist: "곡명과 아티스트 복사",
    ogBadgeRecentHistory: "최근 기록",
    backToSearch: "검색으로 돌아가기",
    clearHistory: "기록 비우기",
    clearHistoryConfirm: "최근 기록을 모두 비울까요?",
    historySaveFailed: "기록을 저장할 수 없습니다.",
    searchLoading: "검색 중…",
    invalidSpotifyUrl: "올바른 Spotify URL을 입력하세요.",
    unexpectedContentType: "Spotify가 지원하지 않는 응답을 반환했습니다.",
    unableToFetchSongDetails: "곡 정보를 추출할 수 없습니다.",
    requestTimedOut: "요청 시간이 초과되었습니다.",
    rateLimitedBySpotify: "현재 Spotify 요청이 제한되고 있습니다.",
    failedToFetchTitle: "곡 정보를 불러오지 못했습니다.",
  },
  ja: {
    title: "Spotify Copy",
    subtitle: "ワンクリックで曲情報をコピー",
    metadataDescription:
      "SpotifyのトラックURLを貼り付けて、曲名とアーティスト名をワンクリックでコピー。",
    placeholder: "Spotify URLを入力",
    search: "検索",
    history: "履歴",
    copyAll: "全てコピー",
    song: "曲名",
    artist: "アーティスト",
    all: "全て",
    copied: "コピーしました",
    allInfo: "全情報",
    errorOccurred: "エラーが発生しました",
    requestFailed: "リクエスト失敗",
    networkError: "ネットワークエラーが発生しました。",
    light: "ライト",
    dark: "ダーク",
    switchToLightMode: "ライトモードに切り替え",
    switchToDarkMode: "ダークモードに切り替え",
    selectLanguage: "言語を選択",
    languageMenu: "言語",
    nowPlaying: "再生中",
    albumArt: "アルバムアート",
    ogBadgePasteUrl: "Spotify URLを貼り付け",
    ogBadgeCopyTitleArtist: "曲名とアーティストをコピー",
    ogBadgeRecentHistory: "最近の履歴",
    backToSearch: "検索に戻る",
    clearHistory: "履歴を削除",
    clearHistoryConfirm: "最近の履歴をすべて削除しますか？",
    historySaveFailed: "履歴を保存できませんでした。",
    searchLoading: "検索中…",
    invalidSpotifyUrl: "有効なSpotify URLを入力してください。",
    unexpectedContentType: "Spotifyが未対応のレスポンスを返しました。",
    unableToFetchSongDetails: "曲情報を抽出できませんでした。",
    requestTimedOut: "リクエストがタイムアウトしました。",
    rateLimitedBySpotify: "現在Spotifyのリクエスト制限がかかっています。",
    failedToFetchTitle: "曲情報を取得できませんでした。",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export const detectLocale = (): Locale => {
  if (typeof window === "undefined") return "en";

  const browserLang = navigator.language.toLowerCase();

  if (browserLang.startsWith("ko")) return "ko";
  if (browserLang.startsWith("ja")) return "ja";

  return "en";
};

export const getTranslation = (locale: Locale, key: TranslationKey): string => {
  return translations[locale][key];
};

export const getAlbumArtAlt = (locale: Locale, title: string): string => {
  switch (locale) {
    case "ko":
      return `${title} ${translations.ko.albumArt}`;
    case "ja":
      return `${title}の${translations.ja.albumArt}`;
    default:
      return `${title} ${translations.en.albumArt}`;
  }
};
