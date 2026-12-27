"use client";
import { useRef, useState } from "react";

export interface TestCase { name: string; url: string; cors: boolean; type?: string; onlyIfPassed?: string[] }
interface Result { name: string; text: string; ok: boolean }

const sec = (ms: number) => `${(ms / 1000).toFixed(1)} 秒`;

/** 靜音播放一支影片：確認有畫面、時間會前進，再跳到 70% 確認可以拖拉 */
function playOne(box: HTMLElement, c: TestCase): Promise<{ ok: boolean; text: string }> {
  return new Promise((done) => {
    const v = document.createElement("video");
    const t0 = performance.now();
    let playedAt = 0;
    let target = -1;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.preload = "auto";
    if (c.cors) v.crossOrigin = "anonymous";
    v.className = "block h-64 w-full bg-black object-contain";
    const finish = (ok: boolean, text: string) => {
      clearTimeout(timer);
      v.onerror = v.ontimeupdate = null;
      v.pause();
      v.removeAttribute("src");
      v.replaceChildren();
      v.load();
      v.remove();
      done({ ok, text });
    };
    const fail = (why: string) =>
      playedAt
        ? finish(false, `⚠️ 播得出來（${sec(playedAt)}），但跳到後面失敗：${why}`)
        : finish(false, `❌ 播不出來：${why}`);
    const timer = setTimeout(() => fail(`等了 40 秒沒反應（狀態 ${v.readyState}/${v.networkState}）`), 40000);
    v.onerror = () => fail(`錯誤 ${v.error?.code ?? "?"} ${v.error?.message ?? ""}（${sec(performance.now() - t0)}）`);
    v.ontimeupdate = () => {
      if (!playedAt && v.currentTime > 1) {
        if (!v.videoWidth) return fail("只有聲音，沒有畫面");
        playedAt = performance.now() - t0;
        target = v.duration * 0.7;
        v.currentTime = target;
      } else if (playedAt && !v.seeking && v.currentTime > target + 0.3) {
        finish(true, `✅ 播得出來，${sec(playedAt)}後開始，跳到後面也正常（${v.videoWidth}x${v.videoHeight}）`);
      }
    };
    if (c.type) {
      const s = document.createElement("source");
      s.src = c.url;
      s.type = c.type;
      s.onerror = () => fail(`來源錯誤（${sec(performance.now() - t0)}）`);
      v.append(s);
    } else {
      v.src = c.url;
    }
    box.replaceChildren(v);
    v.play().catch((e: Error) => {
      if (e.name === "NotAllowedError") fail("瀏覽器不准自動播放");
    });
  });
}

export default function VideoTest({ cases }: { cases: TestCase[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [now, setNow] = useState("");
  const [state, setState] = useState<"idle" | "running" | "done">("idle");

  const start = async () => {
    setState("running");
    const list: Result[] = [];
    for (const c of cases) {
      if (c.onlyIfPassed && !list.some((r) => r.ok && c.onlyIfPassed!.includes(r.name))) {
        list.push({ name: c.name, ok: false, text: "略過（前面同樣的方式沒有成功）" });
      } else {
        setNow(c.name);
        list.push({ name: c.name, ...(await playOne(box.current!, c)) });
      }
      setResults([...list]);
    }
    setNow("");
    setState("done");
  };

  return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-xl font-bold">影片播放測試</h1>
      <p className="text-sm">按下開始後不用操作，等全部跑完，把結果截圖給我。影片會靜音播放，建議用 Wi-Fi。</p>
      <button
        type="button"
        onClick={start}
        disabled={state === "running"}
        className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-bold text-white disabled:opacity-50"
      >
        {state === "running" ? "測試中，請稍候" : state === "done" ? "再測一次" : "開始測試"}
      </button>
      {now && <p className="text-sm">正在測：{now}</p>}
      <div ref={box} className="overflow-hidden rounded-lg" />
      <ol className="space-y-2 text-sm">
        {results.map((r) => (
          <li key={r.name} className="rounded-lg border border-[var(--card-border)] p-3">
            <b>{r.name}</b>
            <br />
            {r.text}
          </li>
        ))}
      </ol>
      {state === "done" && (
        <p className="break-all text-xs">
          測完了。HEVC：{document.createElement("video").canPlayType('video/mp4; codecs="hvc1"') || "不支援"}。{navigator.userAgent}
        </p>
      )}
    </div>
  );
}
