"use client";
import { useCallback, useEffect, useState } from "react";
import { copyToClipboard } from "@/lib/clipboard";

const COPIED_FEEDBACK_MS = 2000;

export interface CopyResult {
  id: string;
  text: string;
  ok: boolean;
}

/**
 * 복사하고 결과를 돌려준다. 결과는 누른 자리에 표시한다.
 * 성공 표시는 잠시 뒤 사라지고, 실패는 직접 복사할 수 있도록 닫을 때까지 남는다.
 */
export const useCopy = () => {
  const [result, setResult] = useState<CopyResult | null>(null);

  useEffect(() => {
    if (!result?.ok) return;
    const timeoutId = setTimeout(() => setResult(null), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timeoutId);
  }, [result]);

  const copy = useCallback(async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    setResult({ id, text, ok });
  }, []);

  const dismiss = useCallback(() => setResult(null), []);

  return { result, copy, dismiss };
};
