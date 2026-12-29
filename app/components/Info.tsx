"use client";
import Image from "next/image";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Copy, CornerDownLeft, Music } from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";
import { useLanguage } from "@/context/LanguageContext";

const COPIED_FEEDBACK_MS = 2000;

const CARD_CLASS = "w-full neo-card rounded-3xl p-2";
const COPY_ALL_CLASS =
  "w-full flex items-start gap-4 p-3 rounded-2xl border-2 border-accent bg-accent/10";
const ARTWORK_CLASS = "w-[72px] h-[72px] shrink-0 rounded-lg";

interface InfoProps {
  title: string;
  artist: string;
  imgURL: string | null;
  copyAllRef: React.RefObject<HTMLButtonElement | null>;
}

type CopyTarget = "all" | "song" | "artist";

// Enter를 누른 채로 조회가 끝나면 키 반복이 복사까지 실행하므로 막는다
const ignoreRepeatedEnter = (e: React.KeyboardEvent) => {
  if (e.key === "Enter" && e.repeat) e.preventDefault();
};

const preventDefault = (e: React.SyntheticEvent) => e.preventDefault();

// [rerender-memo] React.memo로 래핑하여 props가 변경될 때만 리렌더링
export const Info: React.FC<InfoProps> = React.memo(({ title, artist, imgURL, copyAllRef }) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState<CopyTarget | null>(null);
  const info = `${title} - ${artist}`;

  useEffect(() => {
    if (!copied) return;
    const timeoutId = setTimeout(() => setCopied(null), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timeoutId);
  }, [copied]);

  const handleCopy = async (target: CopyTarget, text: string, label: string) => {
    const success = await copyToClipboard(text);
    if (success) {
      setCopied(target);
      toast.success(`${label} ${t("copied")}`, {
        description: text,
      });
    }
  };

  const parts = [
    { target: "song", label: t("song"), text: title },
    { target: "artist", label: t("artist"), text: artist },
  ] as const;

  return (
    <div className={`${CARD_CLASS} animate-in fade-in duration-200`}>
      <button
        ref={copyAllRef}
        onKeyDown={ignoreRepeatedEnter}
        onClick={() => handleCopy("all", info, t("allInfo"))}
        className={`${COPY_ALL_CLASS} group text-left text-foreground transition-colors duration-200 hover:bg-accent/20 active:bg-accent/25 focus-visible:!outline-foreground`}
      >
        {imgURL ? (
          <Image
            onContextMenu={preventDefault}
            onDragStart={preventDefault}
            draggable={false}
            className={`${ARTWORK_CLASS} object-cover select-none bg-muted`}
            src={imgURL}
            alt=""
            width={72}
            height={72}
          />
        ) : (
          <span className={`${ARTWORK_CLASS} flex items-center justify-center bg-muted`}>
            <Music className="w-7 h-7 text-muted-foreground" aria-hidden="true" />
          </span>
        )}

        <span className="flex-1 min-w-0 min-h-[72px] flex flex-col justify-between gap-2">
          <span className="text-lg leading-snug font-semibold [overflow-wrap:anywhere]">
            {info}
          </span>
          <span className="flex items-center gap-2 text-sm font-medium">
            {copied === "all" ? (
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            {copied === "all" ? t("copied") : t("copyAll")}
            <span
              className="ml-auto hidden items-center gap-1 text-muted-foreground [@media(hover:hover)]:group-focus:flex"
              aria-hidden="true"
            >
              <CornerDownLeft className="w-4 h-4" />
              Enter
            </span>
          </span>
        </span>
      </button>

      <div className="mt-2 divide-y divide-border">
        {parts.map(({ target, label, text }) => (
          <div key={target} className="py-0.5">
            <button
              onClick={() => handleCopy(target, text, label)}
              className="w-full flex items-center gap-4 px-3.5 py-2.5 rounded-xl text-left transition-colors duration-200 hover:bg-muted active:bg-muted focus-visible:!outline-foreground focus-visible:!-outline-offset-2"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-sm text-muted-foreground">{label}</span>
                <span className="block font-medium text-foreground [overflow-wrap:anywhere]">
                  {text}
                </span>
              </span>
              {copied === target ? (
                <Check className="w-5 h-5 shrink-0 text-foreground" aria-hidden="true" />
              ) : (
                <Copy className="w-5 h-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span className="sr-only">{copied === target ? t("copied") : t("copy")}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
});

Info.displayName = "Info";

// 제목이 한 줄인 결과와 같은 크기를 차지해, 결과가 도착할 때 아래의 기록이 덜 움직이게 한다
export const InfoSkeleton = () => (
  <div className={CARD_CLASS} aria-hidden="true">
    <div className="animate-pulse">
      <div className={`${COPY_ALL_CLASS} !border-border !bg-transparent`}>
        <div className={`${ARTWORK_CLASS} bg-muted`} />
        <div className="flex-1 h-[72px] flex flex-col justify-between py-1">
          <div className="h-5 w-4/5 rounded bg-muted" />
          <div className="h-4 w-1/3 rounded bg-muted" />
        </div>
      </div>
      <div className="mt-2 divide-y divide-border">
        {["w-3/5", "w-2/5"].map((width) => (
          <div key={width} className="h-[69px] px-3.5 flex flex-col justify-center gap-2">
            <div className="h-3 w-12 rounded bg-muted" />
            <div className={`h-4 rounded bg-muted ${width}`} />
          </div>
        ))}
      </div>
    </div>
  </div>
);
