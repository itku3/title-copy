"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { Info, InfoSkeleton } from "./components/Info";
import { InputLink } from "./components/InputLink";
import { Settings } from "./components/Settings";
import { AlbumBackground } from "./components/AlbumBackground";
import { ArrowLeft } from "lucide-react";
import { History, songKey, type SongData } from "./components/History";
import { InputError, type InputProblem } from "./components/InputError";
import type { TranslationKey } from "@/lib/i18n";
import { fromAddress, toAddress } from "@/lib/track-address.mjs";
import { useLanguage } from "@/context/LanguageContext";
import { useDynamicColor } from "@/context/DynamicColorContext";

const HISTORY_STORAGE_KEY = "spotify-copy-history";
const HISTORY_MAX = 50;

const FETCH_ERRORS: Record<string, TranslationKey> = {
  "Invalid or disallowed URL": "invalidSpotifyUrl",
  "Not a track link": "trackLinksOnly",
  "Track not found": "trackNotFound",
  "Short link unresolved": "shortLinkUnresolved",
  "Unexpected content type": "unexpectedContentType",
  "Unable to fetch song details": "unableToFetchSongDetails",
  "Request timed out": "requestTimedOut",
  "Rate limited by Spotify": "rateLimitedBySpotify",
};

// 첫 화면에서 결과로 넘어올 때 쌓은 방문 기록인지 표시한다. 새로고침해도 유지된다.
const PUSHED_STATE = "pushedResult";

// 저장된 값이 깨져 있어도 화면은 열려야 한다
const isSongData = (value: unknown): value is SongData => {
  const song = value as SongData | null;
  return typeof song?.title === "string" && typeof song?.artist === "string";
};


// [rendering-hoist-jsx] 컴포넌트 외부로 정적 JSX를 호이스팅
// → 렌더링마다 동일한 JSX 객체를 재생성하는 비용을 없애고,
//   React reconciler가 동일 참조임을 인식하여 불필요한 diff를 건너뜀
const DecorativeBackground = (
  <div className="fixed inset-0 pointer-events-none">
    <div className="absolute top-[-20%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-gradient-to-br from-accent/8 to-transparent blur-3xl" />
    <div className="absolute bottom-[-30%] right-[-15%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tl from-accent/5 to-transparent blur-3xl" />
  </div>
);

// 터치 기기에서는 자동 포커스가 키보드를 띄워 화면을 가리므로 제외
const canAutoFocusInput = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export default function Home() {
  const [currentSong, setCurrentSong] = useState<SongData | null>(null);
  const [history, setHistory] = useState<SongData[]>([]);
  // 실패하면 이전 결과가 다시 보이므로, 이번 조회의 성공 여부는 currentSong과 따로 관리한다
  const [lookup, setLookup] = useState<"idle" | "loading" | "found">("idle");
  const isFetching = lookup === "loading";
  // 서버/클라이언트 hydration 불일치 방지: 마운트 후에만 localStorage를 읽음
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const copyAllRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const requestRef = useRef(0);
  // 조회가 끝나 화면이 바뀐 뒤 포커스를 옮길 곳
  const pendingFocusRef = useRef<"result" | "input" | null>(null);
  const { t } = useLanguage();
  const [problem, setProblem] = useState<InputProblem | null>(null);
  const [historyError, setHistoryError] = useState(false);
  const { extractAndApplyColors, resetColors } = useDynamicColor();

  useEffect(() => {
    if (canAutoFocusInput()) inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (isFetching) return;
    const target = pendingFocusRef.current;
    pendingFocusRef.current = null;

    if (target === "input") {
      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (target === "result" && !document.activeElement?.closest('[role="menu"]')) {
      copyAllRef.current?.focus();
    }
  }, [isFetching]);

  // 마운트 후 localStorage에서 히스토리 로드
  useEffect(() => {
    let nextHistory: SongData[] = [];

    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) nextHistory = parsed.filter(isSongData);
      }
    } catch {}

    queueMicrotask(() => {
      setHistory(nextHistory);
      setHistoryLoaded(true);
    });
  }, []);

  // localStorage에 히스토리 저장 (로드 완료 후에만 실행하여 빈 배열로 덮어쓰기 방지)
  useEffect(() => {
    if (!historyLoaded) return;
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      queueMicrotask(() => setHistoryError(true));
    }
  }, [history, historyLoaded]);

  // [rerender-memo] useCallback으로 핸들러를 메모이제이션
  // → InputLink(React.memo)에 props로 전달될 때 참조 동일성을 보장하여
  //   부모 렌더링 시 자식 컴포넌트의 불필요한 리렌더링을 방지
  const fetchTitle = useCallback(async (url: string, fromHistoryEntry = false) => {
    const request = ++requestRef.current;
    setLookup("loading");
    setProblem(null);

    try {
      const response = await fetch(
        `/api/fetch?url=${encodeURIComponent(url)}`
      );
      // 서버 장애 시 JSON이 아닌 오류 페이지가 올 수 있다
      const data = await response.json().catch(() => null);
      if (request !== requestRef.current) return false;

      if (!response.ok || !data) {
        pendingFocusRef.current = "input";
        setLookup("idle");
        setProblem({ message: FETCH_ERRORS[data?.error] ?? "failedToFetchTitle" });
        return false;
      }

      const songData: SongData = {
        title: data.title,
        artist: data.artist,
        imgURL: data.imgURL,
      };

      // 뒤로가기 한 번이면 첫 화면이 되도록 결과끼리는 기록을 덮어쓴다
      const address = toAddress(data.url);
      if (!fromHistoryEntry && address !== "/") {
        if (new URLSearchParams(window.location.search).has("track")) {
          window.history.replaceState(window.history.state, "", address);
        } else {
          window.history.pushState({ [PUSHED_STATE]: true }, "", address);
        }
      }

      pendingFocusRef.current = "result";
      setLookup("found");
      setCurrentSong(songData);
      // 같은 곡을 다시 조회하면 중복으로 쌓지 않고 맨 위로 올린다
      setHistory((prev) =>
        [
          ...prev.filter(
            (song) => songKey(song) !== songKey(songData)
          ),
          songData,
        ].slice(-HISTORY_MAX)
      );
      if (songData.imgURL) {
        void extractAndApplyColors(songData.imgURL);
      } else {
        resetColors();
      }
      return true;
    } catch {
      if (request !== requestRef.current) return false;
      pendingFocusRef.current = "input";
      setLookup("idle");
      setProblem({ message: "networkError" });
      return false;
    }
  }, [extractAndApplyColors, resetColors]);

  // [rerender-functional-setstate] 히스토리 항목 추가 시 함수형 setState 사용(fetchTitle 내부)
  // → prev 참조를 직접 받아 최신 상태 기반으로 업데이트하므로 stale closure 문제 없음

  // [rerender-memo] 의존성이 없는 핸들러는 빈 배열로 한 번만 생성
  const clearHistory = useCallback(() => {
    if (!window.confirm(t("clearHistoryConfirm"))) return;
    setHistory([]);
    // 비우면 버튼이 사라지므로 포커스를 입력창으로 옮긴다
    if (canAutoFocusInput()) inputRef.current?.focus();
  }, [t]);

  const showHome = useCallback(() => {
    // 진행 중인 조회가 뒤늦게 결과 화면을 다시 띄우지 않도록 무효화
    requestRef.current++;
    setLookup("idle");
    setCurrentSong(null);
    setProblem(null);
    resetColors();
    // 눌렀던 뒤로 버튼이 사라지므로 포커스를 옮긴다. 터치 기기는 키보드가 뜨지 않게 제목으로 보낸다.
    if (canAutoFocusInput()) inputRef.current?.focus();
    else headingRef.current?.focus({ preventScroll: true });
  }, [resetColors]);

  const handleBack = useCallback(() => {
    if (window.history.state?.[PUSHED_STATE]) {
      window.history.back();
      return;
    }
    // 결과 주소로 바로 들어온 경우에는 돌아갈 기록이 없다
    window.history.replaceState(null, "", "/");
    showHome();
  }, [showHome]);

  // 새로고침, 주소로 바로 진입, 브라우저의 뒤로/앞으로를 주소에 맞춰 반영한다
  useEffect(() => {
    const showAddress = () => {
      const url = fromAddress(window.location.search);
      if (url) void fetchTitle(url, true);
      else showHome();
    };

    window.addEventListener("popstate", showAddress);
    return () => window.removeEventListener("popstate", showAddress);
  }, [fetchTitle, showHome]);

  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    const url = fromAddress(window.location.search);
    // 마운트가 끝난 뒤 조회해 effect 안에서 state를 바로 바꾸지 않는다
    if (url) queueMicrotask(() => void fetchTitle(url, true));
  }, [fetchTitle]);

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Album art blurred background */}
      <AlbumBackground imgURL={currentSong?.imgURL ?? null} />

      {/* Decorative background elements */}
      {!currentSong && DecorativeBackground}

      <Settings />

      {/* Back button */}
      {currentSong && (
        <button
          onClick={handleBack}
          aria-label={t("backToSearch")}
          title={t("backToSearch")}
          className="absolute lg:fixed top-5 left-5 z-50 p-3 rounded-xl neo-card text-foreground hover:border-accent/60 active:border-accent transition-colors duration-200"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {/* 제목과 검색창은 모든 상태에서 같은 자리에 있고, 결과는 항상 그 아래에 나타난다 */}
      <div className="relative z-10 w-full max-w-lg min-h-screen mx-auto flex flex-col gap-4 pt-24 sm:pt-[14vh] pb-16 px-4">
        <div className="mb-2 text-center">
          <h1 ref={headingRef} tabIndex={-1} className="outline-none font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
            Spotify <span className={currentSong ? "text-on-album" : "text-accent"}>Copy</span>
          </h1>
          {/* 앨범 배경 위에서는 읽기 어려우므로 자리만 유지하고 숨긴다 */}
          <p className={`mt-1 text-muted-foreground ${currentSong ? "invisible" : ""}`}>
            {t("subtitle")}
          </p>
        </div>

        <p role="status" className="sr-only">
          {lookup === "loading" && t("searchLoading")}
          {lookup === "found" && t("songFound")}
        </p>

        <InputLink
          inputRef={inputRef}
          isSubmitting={isFetching}
          hasResult={currentSong !== null}
          hasError={problem !== null}
          onProblem={setProblem}
          onFetchTitle={fetchTitle}
        />

        {problem && <InputError problem={problem} />}

        {isFetching ? (
          <InfoSkeleton />
        ) : (
          currentSong && <Info {...currentSong} copyAllRef={copyAllRef} />
        )}

        {history.length > 0 && (
          <History songs={history} saveFailed={historyError} onClear={clearHistory} />
        )}
      </div>
    </main>
  );
}
