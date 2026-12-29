"use client";
import React, { useState, useCallback, useEffect, useRef } from "react";
import { ClipboardPaste, Link2, Loader2, Search } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { readSpotifyLink } from "@/lib/spotify-track-url.mjs";
import { INPUT_ERROR_ID, type InputProblem } from "./InputError";

interface InputLinkProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  isSubmitting: boolean;
  hasResult: boolean;
  hasError: boolean;
  onProblem: (problem: InputProblem | null) => void;
  onFetchTitle: (url: string) => Promise<boolean>;
}

// [rerender-memo] React.memo로 래핑하여 props가 바뀔 때만 리렌더링
// → page.tsx에서 onFetchTitle을 useCallback으로 전달하므로 불필요한 리렌더링 방지
export const InputLink: React.FC<InputLinkProps> = React.memo(({ inputRef, isSubmitting, hasResult, hasError, onProblem, onFetchTitle }) => {
  const [inputText, setInputText] = useState<string>("");
  const pendingUrlRef = useRef<string | null>(null);
  const { t } = useLanguage();
  const canPaste = !inputText.trim() && !isSubmitting;

  const lookUp = useCallback(async (url: string) => {
    // 조회 중에 다른 링크를 붙여넣으면 새 조회로 대체하고, 같은 링크의 반복은 무시한다
    if (!url || (isSubmitting && url === pendingUrlRef.current)) return;
    pendingUrlRef.current = url;
    setInputText(url);
    const succeeded = await onFetchTitle(url);
    if (succeeded) {
      setInputText("");
    }
  }, [isSubmitting, onFetchTitle]);

  // 글에서 읽은 링크를 조회한다. 조회할 수 없는 Spotify 링크는 요청 없이 알려 준다.
  const submitText = useCallback((text: string, unreadable: InputProblem) => {
    const link = readSpotifyLink(text);

    if (link && link.kind !== "other") {
      void lookUp(link.url);
      return;
    }

    onProblem(link ? { message: "trackLinksOnly" } : unreadable);
    inputRef.current?.focus();
  }, [inputRef, lookUp, onProblem]);

  // Spotify 링크는 페이지 어디에 붙여넣어도 바로 처리한다.
  // 링크가 없는 글은 브라우저의 기본 붙여넣기에 맡긴다.
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const text = e.clipboardData?.getData("text") ?? "";
      const link = readSpotifyLink(text);
      if (!link) return;
      e.preventDefault();
      if (link.kind === "other") setInputText(text.trim());
      submitText(text, { message: "invalidSpotifyUrl" });
    };

    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [submitText]);

  const handlePasteClick = async () => {
    let text: string;

    try {
      text = await navigator.clipboard.readText();
    } catch {
      // 권한 거부 또는 미지원: 직접 붙여넣을 수 있도록 입력창으로 보낸다
      onProblem({ message: "clipboardUnavailable" });
      inputRef.current?.focus();
      return;
    }

    // 클립보드 내용은 사적인 텍스트일 수 있으므로 화면에 표시하지 않는다
    submitText(text, {
      message: "noTrackLinkInClipboard",
      hint: "noTrackLinkInClipboardHint",
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = inputText.trim();
    if (text) submitText(text, { message: "invalidSpotifyUrl" });
  };

  const ButtonIcon = isSubmitting ? Loader2 : canPaste ? ClipboardPaste : Search;

  return (
    <form
      onSubmit={handleFormSubmit}
      // 브라우저 기본 말풍선은 언어 설정을 따르지 않으므로 직접 검사한다
      noValidate
      className="w-full flex items-center gap-2 p-2 rounded-2xl neo-card transition-colors duration-200 has-[input:focus-visible]:outline has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-foreground"
      aria-busy={isSubmitting}
    >
      <div className="flex-1 min-w-0 flex items-center gap-3 pl-3 sm:pl-4">
        <label htmlFor="spotify-url-input" className="sr-only">
          {t("placeholder")}
        </label>
        <Link2 className="hidden sm:block w-5 h-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {/* 조회 중에 disabled를 쓰면 포커스를 잃으므로 readOnly로 입력만 막는다 */}
        <input
          ref={inputRef}
          id="spotify-url-input"
          name="spotifyUrl"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={t("placeholder")}
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            onProblem(null);
          }}
          aria-invalid={hasError}
          aria-describedby={hasError ? INPUT_ERROR_ID : undefined}
          className="flex-1 min-w-0 bg-transparent border-none !outline-none text-ellipsis text-foreground placeholder:text-muted-foreground py-3 text-base"
          readOnly={isSubmitting}
        />
      </div>

      <button
        type={canPaste ? "button" : "submit"}
        onClick={canPaste ? handlePasteClick : undefined}
        aria-disabled={isSubmitting}
        className={`shrink-0 min-h-12 px-4 sm:px-5 rounded-xl font-semibold flex items-center gap-2 whitespace-nowrap ${
          isSubmitting
            ? "bg-muted text-muted-foreground cursor-progress"
            : // 결과가 있을 때는 "전체 복사"가 주 동작이므로 붙여넣기를 낮춘다
              hasResult && canPaste
              ? "btn-secondary"
              : "btn-accent"
        }`}
      >
        <ButtonIcon
          className={`w-4 h-4 shrink-0 ${isSubmitting ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        {isSubmitting ? (
          <span className="sr-only sm:not-sr-only">{t("searchLoading")}</span>
        ) : (
          <span>{canPaste ? t("paste") : t("search")}</span>
        )}
      </button>
    </form>
  );
});

InputLink.displayName = "InputLink";
