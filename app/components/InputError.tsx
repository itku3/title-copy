"use client";
import React from "react";
import { CircleAlert } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { TranslationKey } from "@/lib/i18n";

export interface InputProblem {
  message: TranslationKey;
  hint?: TranslationKey;
}

export const INPUT_ERROR_ID = "spotify-url-error";

/** 다음 조회나 입력이 있을 때까지 입력창 바로 아래에 남는다. */
export const InputError = ({ problem }: { problem: InputProblem }) => {
  const { t } = useLanguage();

  return (
    <div
      id={INPUT_ERROR_ID}
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-destructive/60 bg-card px-4 py-3 text-sm text-foreground"
    >
      <CircleAlert className="w-5 h-5 shrink-0 text-destructive" aria-hidden="true" />
      <p className="min-w-0">
        {t(problem.message)}
        {problem.hint && <span className="block text-muted-foreground">{t(problem.hint)}</span>}
      </p>
    </div>
  );
};
