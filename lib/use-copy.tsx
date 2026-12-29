"use client";
import { useCallback } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { copyToClipboard } from "@/lib/clipboard";

const COPY_FAILED_TOAST_ID = "copy-failed";

/** 텍스트를 복사하고 결과를 토스트로 알린다. 복사에 성공했는지를 반환한다. */
export const useCopy = () => {
  const { t } = useLanguage();

  return useCallback(async (text: string, label: string): Promise<boolean> => {
    const success = await copyToClipboard(text);

    if (success) {
      toast.dismiss(COPY_FAILED_TOAST_ID);
      toast.success(`${label} ${t("copied")}`, { description: text });
    } else {
      // 직접 선택해 복사할 수 있도록 닫을 때까지 남겨 둔다.
      // 스와이프로 닫는 동작은 텍스트 선택을 방해하므로 끈다.
      toast.error(t("copyFailed"), {
        id: COPY_FAILED_TOAST_ID,
        description: <span className="select-all [overflow-wrap:anywhere]">{text}</span>,
        duration: Infinity,
        dismissible: false,
        action: { label: t("close"), onClick: () => {} },
      });
    }

    return success;
  }, [t]);
};
