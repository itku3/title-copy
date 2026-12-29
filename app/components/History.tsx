"use client";
import Image from "next/image";
import React, { useMemo, useState } from "react";
import { Check, ChevronDown, Clock, Copy, Music, Trash2, User } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useCopy } from "@/lib/use-copy";
import { CopiedAnnouncement, CopyFailed } from "./CopyStatus";

export interface SongData {
  title: string;
  artist: string;
  imgURL: string | null;
}

// 방금 복사한 곡을 다시 찾는 안전망이므로 처음에는 최근 몇 곡만 보여 준다
const RECENT_COUNT = 3;

export const songKey = (song: SongData) => `${song.title}\u0000${song.artist}`;

const preventDefault = (e: React.SyntheticEvent) => e.preventDefault();

interface HistoryProps {
  songs: SongData[];
  saveFailed: boolean;
  onClear: () => void;
}

export const History = React.memo(({ songs, saveFailed, onClear }: HistoryProps) => {
  const { t } = useLanguage();
  const { result, copy, dismiss } = useCopy();
  const [showAll, setShowAll] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const newestFirst = useMemo(() => [...songs].reverse(), [songs]);
  const visible = showAll ? newestFirst : newestFirst.slice(0, RECENT_COUNT);
  const hidden = newestFirst.length - RECENT_COUNT;

  return (
    <div className="w-full mt-4 neo-card rounded-3xl p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="flex items-center gap-3 pb-3 border-b border-border">
        <div className="w-8 h-8 rounded-xl bg-accent/10 flex items-center justify-center">
          <Clock className="w-4 h-4 text-accent" aria-hidden="true" />
        </div>
        <h2 className="font-display font-semibold text-xl text-foreground">{t("history")}</h2>
        <button
          onClick={onClear}
          aria-label={t("clearHistory")}
          title={t("clearHistory")}
          className="ml-auto w-11 h-11 -mr-2 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 active:bg-destructive/15 transition-colors duration-200"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {saveFailed && (
        <p role="alert" className="mt-2 text-sm text-destructive">{t("historySaveFailed")}</p>
      )}

      <ul className="divide-y divide-border">
        {visible.map((song) => {
          const key = songKey(song);
          const full = `${song.title} - ${song.artist}`;
          const open = openKey === key;
          const copiedId = result?.ok ? result.id : null;
          const parts = [
            { id: `${key}\u0000song`, icon: Music, label: t("song"), text: song.title },
            { id: `${key}\u0000artist`, icon: User, label: t("artist"), text: song.artist },
          ];

          return (
            <li key={key} className="py-1.5">
              <div className="flex items-center gap-1">
                {/* 결과 카드처럼 곡 전체가 "전체 복사" 버튼이다 */}
                <button
                  onClick={() => copy(key, full)}
                  aria-label={`${t("copyAll")}: ${full}`}
                  className="flex-1 min-w-0 flex items-center gap-3 p-1.5 -ml-1.5 rounded-xl text-left transition-colors duration-200 hover:bg-muted active:bg-muted focus-visible:!-outline-offset-2"
                >
                  {/* 이미지가 없거나 불러오지 못하면 뒤의 아이콘이 보인다 */}
                  <span className="relative w-10 h-10 rounded-[10px] overflow-hidden bg-muted flex items-center justify-center shrink-0">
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
                  </span>
                  <span className="flex-1 min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium text-foreground line-clamp-2">{song.title}</span>
                    <span className="block text-sm text-muted-foreground line-clamp-1">{song.artist}</span>
                  </span>
                  {copiedId === key ? (
                    <span className="shrink-0 flex items-center gap-1 text-sm font-medium text-foreground whitespace-nowrap">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      {t("copied")}
                    </span>
                  ) : (
                    <Copy className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                </button>
                <button
                  onClick={() => setOpenKey(open ? null : key)}
                  aria-expanded={open}
                  aria-label={`${t("copyParts")}: ${full}`}
                  title={t("copyParts")}
                  className="w-11 h-11 -mr-2 shrink-0 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors duration-200"
                >
                  <ChevronDown className={`w-4 h-4 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
              </div>

              {open && (
                <div className="flex gap-2 mt-1.5 mb-1">
                  {parts.map(({ id, icon: Icon, label, text }) => (
                    <button
                      key={id}
                      onClick={() => copy(id, text)}
                      aria-label={`${label}, ${t("copy")}: ${text}`}
                      className="flex-1 min-h-11 flex items-center justify-center gap-1.5 px-2 text-sm font-medium rounded-xl btn-secondary whitespace-nowrap"
                    >
                      {copiedId === id ? (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      {copiedId === id ? t("copied") : label}
                    </button>
                  ))}
                </div>
              )}

              {result && !result.ok && (result.id === key || result.id.startsWith(`${key}\u0000`)) && (
                <CopyFailed text={result.text} onClose={dismiss} />
              )}
            </li>
          );
        })}
      </ul>

      {hidden > 0 && (
        <button
          onClick={() => setShowAll((value) => !value)}
          aria-expanded={showAll}
          className="w-full min-h-11 mt-1 rounded-xl text-sm font-medium btn-secondary"
        >
          {showAll ? t("showLess") : `${t("showMore")} (${hidden})`}
        </button>
      )}

      <CopiedAnnouncement text={result?.ok ? result.text : null} />
    </div>
  );
});

History.displayName = "History";
