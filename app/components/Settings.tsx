"use client";

import React from "react";
import { Sun, Moon, Languages, Check } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage } from "@/context/LanguageContext";
import { Locale } from "@/lib/i18n";
import { useState, useRef, useEffect, useCallback, useId } from "react";

const languages: { code: Locale; label: string; native: string }[] = [
  { code: "en", label: "English", native: "EN" },
  { code: "ko", label: "한국어", native: "KO" },
  { code: "ja", label: "日本語", native: "JA" },
];

// [rerender-memo] React.memo로 래핑하여 테마/언어가 변경될 때만 리렌더링
// → props를 받지 않으므로 부모 리렌더링 시 항상 리렌더링되는 문제를 방지
export const Settings = React.memo(() => {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale, t } = useLanguage();
  const [showLangMenu, setShowLangMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowLangMenu(false);
      }
    };

    // [client-passive-event-listeners] passive: true로 이벤트 리스너 등록
    document.addEventListener("mousedown", handleClickOutside, { passive: true });
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 메뉴 열릴 때 현재 선택된 항목 또는 첫 항목으로 포커스 이동
  useEffect(() => {
    if (showLangMenu) {
      const selected = menuRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]');
      const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitemradio"]');
      (selected ?? first)?.focus();
    }
  }, [showLangMenu]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!showLangMenu) return;
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? []
    );
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);

    if (e.key === "Tab") {
      // 메뉴를 닫고, 언어 버튼을 기준으로 다음 위치로 이동하게 둔다
      triggerRef.current?.focus();
      setShowLangMenu(false);
    } else if (e.key === "Escape") {
      setShowLangMenu(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(idx + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1]?.focus();
    }
  }, [showLangMenu]);

  const currentLang = languages.find((l) => l.code === locale);

  return (
    <div className="absolute lg:fixed top-5 right-5 flex items-center gap-3 z-50">
      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="p-3 rounded-xl neo-card hover:border-accent/60 active:border-accent transition-colors duration-200"
        aria-label={theme === "dark" ? t("switchToLightMode") : t("switchToDarkMode")}
      >
        {theme === "dark" ? (
          <Sun className="w-5 h-5 text-accent" aria-hidden="true" />
        ) : (
          <Moon className="w-5 h-5 text-accent" aria-hidden="true" />
        )}
      </button>

      {/* Language selector */}
      <div className="relative" ref={menuRef} onKeyDown={handleKeyDown}>
        <button
          ref={triggerRef}
          onClick={() => setShowLangMenu((v) => !v)}
          className="p-3 rounded-xl neo-card hover:border-accent/60 active:border-accent transition-colors duration-200 flex items-center gap-2.5"
          aria-label={t("selectLanguage")}
          aria-haspopup="true"
          aria-expanded={showLangMenu}
          aria-controls={menuId}
        >
          <Languages className="w-5 h-5 text-accent" aria-hidden="true" />
          <span className="text-sm font-semibold text-foreground tracking-wide">
            {currentLang?.native}
          </span>
        </button>

        {showLangMenu && (
          <div
            id={menuId}
            role="menu"
            aria-label={t("selectLanguage")}
            className="absolute right-0 mt-3 py-2 w-44 neo-card !bg-card rounded-2xl shadow-2xl animate-scale-in origin-top-right overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-2 border-b border-border/30 mb-1" aria-hidden="true">
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                {t("languageMenu")}
              </p>
            </div>

            {languages.map((lang) => (
              <button
                key={lang.code}
                role="menuitemradio"
                aria-checked={locale === lang.code}
                onClick={() => {
                  setLocale(lang.code);
                  setShowLangMenu(false);
                  triggerRef.current?.focus();
                }}
                className={`
                  w-full px-4 py-3 text-left text-sm transition-colors duration-200 focus-visible:!-outline-offset-2
                  flex items-center justify-between gap-3
                  ${locale === lang.code
                    ? "text-accent bg-accent/10 font-medium"
                    : "text-foreground hover:bg-accent/5 hover:text-accent"
                  }
                `}
              >
                <span className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-muted/50 flex items-center justify-center text-xs font-bold" aria-hidden="true">
                    {lang.native}
                  </span>
                  <span>{lang.label}</span>
                </span>
                {locale === lang.code && (
                  <Check className="w-4 h-4 text-accent" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

Settings.displayName = "Settings";
