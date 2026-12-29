"use client";
import React from "react";
import { CircleAlert, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

/** 복사에 성공하면 스크린 리더에만 알린다. 화면 표시는 누른 버튼이 맡는다. */
export const CopiedAnnouncement = ({ text }: { text: string | null }) => {
  const { t } = useLanguage();

  return (
    <p role="status" className="sr-only">
      {text && `${t("copied")}: ${text}`}
    </p>
  );
};

/** 복사에 실패하면 직접 선택해 복사할 수 있도록 원문을 보여 준다. */
export const CopyFailed = ({ text, onClose }: { text: string; onClose: () => void }) => {
  const { t } = useLanguage();

  return (
    <div role="alert" className="mt-2 flex items-start gap-3 rounded-xl border border-destructive/60 bg-card p-3">
      <CircleAlert className="w-5 h-5 shrink-0 text-destructive" aria-hidden="true" />
      <p className="flex-1 min-w-0 text-sm text-foreground">
        {t("copyFailed")}
        <span className="mt-1 block select-all font-semibold [overflow-wrap:anywhere]">{text}</span>
      </p>
      <button
        onClick={onClose}
        aria-label={t("close")}
        className="w-11 h-11 -m-2 shrink-0 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
};
