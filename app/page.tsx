"use client";
import Image from "next/image";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Info, InfoSkeleton } from "./components/Info";
import { InputLink } from "./components/InputLink";
import { Settings } from "./components/Settings";
import { AlbumBackground } from "./components/AlbumBackground";
import { Toaster, toast } from "sonner";
import { Copy, Music, User, Clock, ArrowLeft, Trash2 } from "lucide-react";
import { useCopy } from "@/lib/use-copy";
import { useLanguage } from "@/context/LanguageContext";
import { useDynamicColor } from "@/context/DynamicColorContext";

const HISTORY_STORAGE_KEY = "spotify-copy-history";
const HISTORY_MAX = 50;

const preventDefault = (e: React.SyntheticEvent) => e.preventDefault();

interface SongData {
  title: string;
  artist: string;
  imgURL: string | null;
}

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
  const requestRef = useRef(0);
  // 조회가 끝나 화면이 바뀐 뒤 포커스를 옮길 곳
  const pendingFocusRef = useRef<"result" | "input" | null>(null);
  const { t } = useLanguage();
  const copy = useCopy();
  const { extractAndApplyColors, resetColors } = useDynamicColor();

  const getFetchErrorMessage = useCallback((error: string | undefined) => {
    switch (error) {
      case "Invalid or disallowed URL":
        return t("invalidSpotifyUrl");
      case "Not a track link":
        return t("trackLinksOnly");
      case "Track not found":
        return t("trackNotFound");
      case "Unexpected content type":
        return t("unexpectedContentType");
      case "Unable to fetch song details":
        return t("unableToFetchSongDetails");
      case "Request timed out":
        return t("requestTimedOut");
      case "Rate limited by Spotify":
        return t("rateLimitedBySpotify");
      default:
        return t("failedToFetchTitle");
    }
  }, [t]);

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
        nextHistory = JSON.parse(saved);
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
      toast.error(t("errorOccurred"), { description: t("historySaveFailed") });
    }
  }, [history, t, historyLoaded]);

  // [rerender-memo] useCallback으로 핸들러를 메모이제이션
  // → InputLink(React.memo)에 props로 전달될 때 참조 동일성을 보장하여
  //   부모 렌더링 시 자식 컴포넌트의 불필요한 리렌더링을 방지
  const fetchTitle = useCallback(async (url: string) => {
    const request = ++requestRef.current;
    setLookup("loading");
    toast.dismiss();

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
        toast.error(t("errorOccurred"), {
          description: getFetchErrorMessage(data?.error),
        });
        return false;
      }

      const songData: SongData = {
        title: data.title,
        artist: data.artist,
        imgURL: data.imgURL,
      };

      pendingFocusRef.current = "result";
      setLookup("found");
      setCurrentSong(songData);
      // 같은 곡을 다시 조회하면 중복으로 쌓지 않고 맨 위로 올린다
      setHistory((prev) =>
        [
          ...prev.filter(
            (song) => song.title !== songData.title || song.artist !== songData.artist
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
      toast.error(t("requestFailed"), { description: t("networkError") });
      return false;
    }
  }, [extractAndApplyColors, getFetchErrorMessage, resetColors, t]);

  // [rerender-functional-setstate] 히스토리 항목 추가 시 함수형 setState 사용(fetchTitle 내부)
  // → prev 참조를 직접 받아 최신 상태 기반으로 업데이트하므로 stale closure 문제 없음

  // [rerender-memo] 의존성이 없는 핸들러는 빈 배열로 한 번만 생성
  const clearHistory = useCallback(() => {
    if (!window.confirm(t("clearHistoryConfirm"))) return;
    setHistory([]);
  }, [t]);

  const handleBack = useCallback(() => {
    // 진행 중인 조회가 뒤늦게 결과 화면을 다시 띄우지 않도록 무효화
    requestRef.current++;
    setLookup("idle");
    setCurrentSong(null);
    resetColors();
    if (canAutoFocusInput()) inputRef.current?.focus();
  }, [resetColors]);

  // [rerender-derived-state] 파생 데이터(역순 목록)를 useMemo로 캐싱
  // → history가 바뀔 때만 재계산하고, originalIndex를 key로 사용하여
  //   React가 항목 추가/삭제를 정확하게 추적할 수 있도록 stable key 보장
  const reversedHistory = useMemo(
    () => history.map((song, i) => ({ song, originalIndex: i })).reverse(),
    [history]
  );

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
          className="absolute md:fixed top-5 left-5 z-50 p-3 rounded-xl neo-card text-foreground hover:border-accent/60 active:border-accent transition-colors duration-200"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      <Toaster
        richColors
        position="top-center"
        // 모바일에서는 알림이 화면 폭을 채우므로 상단 버튼을 가리지 않게 내린다
        mobileOffset={{ top: 72 }}
        toastOptions={{
          // 강조색은 앨범에 따라 빨강이 될 수도 있어 성공/실패 색은 고정한다
          classNames: {
            success: "!border-success/50 [&_[data-icon]]:text-success",
            error: "!border-destructive/50 [&_[data-icon]]:text-destructive",
          },
          style: {
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            color: "hsl(var(--foreground))",
            fontFamily: "'Noto Sans', sans-serif",
          },
        }}
      />

      {/* 제목과 검색창은 모든 상태에서 같은 자리에 있고, 결과는 항상 그 아래에 나타난다 */}
      <div className="relative z-10 w-full max-w-lg min-h-screen mx-auto flex flex-col gap-4 pt-24 sm:pt-[14vh] pb-16 px-4">
        <div className="mb-2 text-center">
          <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
            Spotify <span className={currentSong ? undefined : "text-accent"}>Copy</span>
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
          onFetchTitle={fetchTitle}
        />

        {isFetching ? (
          <InfoSkeleton />
        ) : (
          currentSong && <Info {...currentSong} copyAllRef={copyAllRef} />
        )}

        {history.length > 0 && (
          <div className="w-full mt-4 neo-card rounded-3xl p-4 sm:p-6 animate-in fade-in duration-200">
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center">
                <Clock className="w-4 h-4 text-accent" aria-hidden="true" />
              </div>
              <h2 className="font-display font-semibold text-xl text-foreground">
                {t("history")}
              </h2>
              <span className="ml-auto text-sm text-muted-foreground font-medium tabular-nums bg-muted/50 px-3 py-1 rounded-full">
                {history.length}
              </span>
              <button
                onClick={clearHistory}
                aria-label={t("clearHistory")}
                className="w-11 h-11 -mx-2 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15 transition-colors duration-200"
                title={t("clearHistory")}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* 모바일에서는 목록 안의 스크롤이 페이지 스크롤을 가로채므로 데스크톱에서만 높이를 제한한다 */}
            <ul className="divide-y divide-border md:max-h-96 md:overflow-y-auto md:-mr-3 md:pr-3">
              {reversedHistory.map(({ song, originalIndex }) => (
                <li key={originalIndex} className="py-4 last:pb-0">
                  <div className="flex items-center gap-3 mb-3">
                    {/* 이미지가 없거나 불러오지 못하면 뒤의 아이콘이 보인다 */}
                    <div className="relative w-10 h-10 rounded-[10px] overflow-hidden bg-muted flex items-center justify-center shrink-0">
                      <Music className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
                      {song.imgURL && (
                        <Image
                          src={song.imgURL}
                          alt=""
                          width={40}
                          height={40}
                          draggable={false}
                          onContextMenu={preventDefault}
                          onDragStart={preventDefault}
                          onError={(e) => {
                            e.currentTarget.style.visibility = "hidden";
                          }}
                          className="absolute inset-0 w-full h-full object-cover select-none"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 [overflow-wrap:anywhere]">
                      <p className="font-medium text-foreground line-clamp-2">
                        {song.title}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {song.artist}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {(
                      [
                        [Copy, t("all"), `${song.title} - ${song.artist}`],
                        [Music, t("song"), song.title],
                        [User, t("artist"), song.artist],
                      ] as const
                    ).map(([Icon, label, text]) => (
                      <button
                        key={label}
                        onClick={() => copy(text, label)}
                        aria-label={`${label}, ${t("copy")}: ${text}`}
                        className="flex-auto min-h-11 flex items-center justify-center gap-1.5 px-2 sm:px-3 text-sm font-medium rounded-xl btn-secondary whitespace-nowrap"
                      >
                        {/* 좁은 화면에서는 세 버튼의 글자가 먼저 들어가야 한다 */}
                        <Icon className="hidden min-[360px]:block w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
