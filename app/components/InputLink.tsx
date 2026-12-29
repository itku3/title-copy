"use client";
import React, { useState, useRef, useCallback } from "react";
import { Search, Link2, ArrowRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface InputLinkProps {
  isSubmitting: boolean;
  onFetchTitle: (url: string) => Promise<boolean>;
}

// [rerender-memo] React.memo로 래핑하여 onFetchTitle props가 바뀔 때만 리렌더링
// → page.tsx에서 onFetchTitle을 useCallback으로 전달하므로 불필요한 리렌더링 방지
export const InputLink: React.FC<InputLinkProps> = React.memo(({ isSubmitting, onFetchTitle }) => {
  const [inputText, setInputText] = useState<string>("");
  const [isFocused, setIsFocused] = useState(false);
  const { t } = useLanguage();

  // [rerender-memo] 제출 핸들러 메모이제이션 - inputText, onFetchTitle 변경 시에만 재생성
  const handleSubmit = useCallback(async () => {
    if (!inputText.trim()) return;
    const succeeded = await onFetchTitle(inputText.trim());
    if (succeeded) {
      setInputText("");
    }
  }, [inputText, onFetchTitle]);

  // [rerender-memo] Enter키 핸들러도 메모이제이션 - handleSubmit이 안정적이면 함께 안정적
  const handleFormSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void handleSubmit();
  }, [handleSubmit]);

  return (
    <div className="w-full max-w-lg my-10 animate-slide-up stagger-2">
      <form
        onSubmit={handleFormSubmit}
        className={`
          relative flex items-center gap-2 p-2 rounded-2xl transition-all duration-400
          ${isFocused ? "neo-card glow-accent-sm" : "neo-card"}
        `}
        aria-busy={isSubmitting}
      >
        {/* Animated border on focus */}
        <div
          className={`
            absolute inset-0 rounded-2xl transition-opacity duration-400 pointer-events-none
            ${isFocused ? "opacity-100" : "opacity-0"}
          `}
          style={{
            background: `linear-gradient(135deg, hsl(var(--accent) / 0.2) 0%, transparent 50%, hsl(var(--accent) / 0.1) 100%)`,
            padding: "1px",
            WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />

        <div className="flex-1 flex items-center gap-3 px-4">
          <label htmlFor="spotify-url-input" className="sr-only">
            {t("placeholder")}
          </label>
          <Link2
            className={`w-5 h-5 shrink-0 transition-all duration-300 ${
              isFocused ? "text-accent rotate-[-15deg]" : "text-muted-foreground"
            }`}
            aria-hidden="true"
          />
          <input
            id="spotify-url-input"
            name="spotifyUrl"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder={t("placeholder")}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground/60 py-3.5 text-base"
            disabled={isSubmitting}
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !inputText.trim()}
          aria-label={isSubmitting ? t("searchLoading") : t("search")}
          className={`
            relative px-5 py-3.5 rounded-xl font-semibold flex items-center gap-2.5
            transition-all duration-300 overflow-hidden group
            ${!isSubmitting && inputText.trim()
              ? "btn-accent"
              : "bg-muted/50 text-muted-foreground cursor-not-allowed"
            }
          `}
        >
          <Search className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:scale-110" />
          <span className="hidden sm:inline">
            {isSubmitting ? t("searchLoading") : t("search")}
          </span>
          <ArrowRight className={`
            w-4 h-4 shrink-0 transition-all duration-300
            ${!isSubmitting && inputText.trim() ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2"}
            hidden sm:block
          `} />
        </button>
      </form>
    </div>
  );
});

InputLink.displayName = "InputLink";
