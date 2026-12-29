export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyWithSelection(text);
  }
};

// 네이티브 Clipboard API가 없거나 거부된 환경을 위한 대체 수단
const copyWithSelection = (text: string): boolean => {
  const previousFocus = document.activeElement as HTMLElement | null;
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.style.position = "fixed";
  textArea.style.left = "-999999px";
  document.body.appendChild(textArea);
  textArea.select();

  try {
    // execCommand는 실패해도 예외 없이 false를 반환할 수 있다
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textArea.remove();
    previousFocus?.focus();
  }
};
