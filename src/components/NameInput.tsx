"use client";

import { useLayoutEffect, useRef } from "react";

interface Props {
  defaultValue?: string;
}

/**
 * 模型名稱輸入框：外觀與單行輸入框相同，但長名稱會自動換行並長高，完整顯示名稱。
 * 名稱仍視為單行資料：Enter 送出表單（與原本 input 行為一致），貼上的換行會轉成空格。
 */
export default function NameInput({ defaultValue }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  };

  useLayoutEffect(() => {
    resize();
    // 視窗寬度改變時換行數會變，需要重新計算高度
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  return (
    <textarea
      ref={ref}
      id="name"
      name="name"
      required
      rows={1}
      maxLength={200}
      defaultValue={defaultValue}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.form?.requestSubmit();
        }
      }}
      onInput={(e) => {
        const el = e.currentTarget;
        if (/[\r\n]/.test(el.value)) {
          const pos = el.selectionStart;
          el.value = el.value.replace(/[\r\n]+/g, " ");
          el.setSelectionRange(pos, pos);
        }
        resize();
      }}
      className="block w-full resize-none overflow-hidden wrap-anywhere rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 text-base leading-normal outline-none focus:border-[var(--accent)]"
    />
  );
}
