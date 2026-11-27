"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { useExperience } from "@/components/experience/ExperienceProvider";
import { hero, loader } from "@/content/client";
import { artboard } from "@/content/theme";
import { background as resolveBackground, sprite } from "@/lib/assets";

/**
 * Bộ motion hoa ly (brand/design-source/lily-bloom): bắt đầu từ 2 nụ hoa
 * (`bloomFrom = 0`, khớp poster `lily-*-closed`), nở chầm chậm qua 121 khung
 * hình tới mãn khai rồi giữ một nhịp trước khi blur chuyển sang Hero.
 */
const LILY = {
  cell: 256,
  columns: 11,
  frames: 121,
  bloomFrom: 0,
  white: { durationMs: 4200, delayMs: 0 },
  red: { durationMs: 3900, delayMs: 450 },
} as const;

/** Dừng nhẹ sau khi hoa nở trọn vẹn để khách ngắm cảnh cuối trước khi blur. */
const HOLD_AFTER_BLOOM_MS = 500;
/** Thời gian tối đa chờ preload (ms) để mạng chậm/lỗi không kẹt khách ngoài loader. */
const MAX_WAIT_MS = 12000;

/**
 * Màn loader mở đầu (nền giấy kem sáng `paper-cream`): dùng bộ motion hoa ly
 * nở 121 khung hình (`lily-white-bloom` + `lily-red-bloom`), không mượn frame
 * của Hero. Hoa trắng nở ngay khi atlas trắng sẵn sàng (không đợi atlas đỏ),
 * hoa đỏ nối nhịp theo sau để mở đầu nhanh hơn và chuyển động thư thả.
 */
export function Loader() {
  const { ready, finishPreload } = useExperience();
  const [progress, setProgress] = useState(0);
  const [whiteReady, setWhiteReady] = useState(false);
  const [redReady, setRedReady] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const whiteCanvasRef = useRef<HTMLCanvasElement>(null);
  const redCanvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);

  const paperCream = resolveBackground("paper-cream");
  const whiteAtlas = sprite("lily-white-bloom");
  const whitePoster = sprite("lily-white-closed");
  const redAtlas = sprite("lily-red-bloom");
  const redPoster = sprite("lily-red-closed");

  const complete = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    finishPreload();
  }, [finishPreload]);

  useEffect(() => {
    if (!loader.enabled) {
      complete();
      return;
    }
    if (ready) return;

    let cancelled = false;
    let raf = 0;
    let holdTimer = 0;
    let preloadDone = false;
    let bloomDone = false;
    let exited = false;

    const triggerExit = (immediate = false) => {
      if (cancelled || exited) return;
      if (!preloadDone || !bloomDone) return;
      exited = true;
      setProgress(100);
      if (immediate) {
        setLeaving(true);
        return;
      }
      holdTimer = window.setTimeout(() => {
        if (!cancelled) setLeaving(true);
      }, HOLD_AFTER_BLOOM_MS);
    };

    // 1. Preload tất cả ảnh trong Hero, mép nối Hero → Thời gian, Intro (nếu bật),
    //    atlas chim én và web font.
    const preloadTasks: Promise<void>[] = [];
    const targets = document.querySelectorAll<HTMLImageElement>(
      "#hero img, #thong-tin > div:first-child img, #thong-tin > .artboard > span:nth-child(-n+3) img, [role='dialog'] img",
    );

    targets.forEach((img) => {
      if (img.loading === "lazy") img.loading = "eager";
      preloadTasks.push(waitForImageElement(img));
    });

    const swallowAtlas = sprite("swallow-flight");
    if (swallowAtlas) preloadTasks.push(loadDecodedImage(swallowAtlas.src).then(() => undefined));

    if (document.fonts?.ready) {
      preloadTasks.push(document.fonts.ready.then(() => undefined).catch(() => undefined));
    }

    const total = Math.max(preloadTasks.length, 1);
    let finished = 0;

    preloadTasks.forEach((task) => {
      task.finally(() => {
        if (cancelled) return;
        finished += 1;
        setProgress(Math.min(99, Math.round((finished / total) * 100)));
      });
    });

    Promise.all(preloadTasks).then(() => {
      if (cancelled) return;
      preloadDone = true;
      triggerExit();
    });

    // 2. Nở từng bông ngay khi atlas của nó sẵn sàng (ly trắng không bị chặn bởi ly đỏ).
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let wImg: HTMLImageElement | null = null;
    let rImg: HTMLImageElement | null = null;
    let wFailed = !whiteAtlas;
    let rFailed = !redAtlas;
    let wStart = 0;
    let rStart = 0;
    let wDone = false;
    let rDone = false;

    const wCtx = whiteCanvasRef.current?.getContext("2d") ?? null;
    const rCtx = redCanvasRef.current?.getContext("2d") ?? null;
    if (wCtx) wCtx.imageSmoothingQuality = "high";
    if (rCtx) rCtx.imageSmoothingQuality = "high";

    const checkBloomComplete = () => {
      const whiteFinished = wDone || wFailed || !wCtx;
      const redFinished = rDone || rFailed || !rCtx;
      if (whiteFinished && redFinished) {
        bloomDone = true;
        triggerExit(reduce);
      }
    };

    const tick = (now: number) => {
      if (cancelled) return;
      let active = false;

      if (wImg && wCtx && !wDone) {
        const wT = Math.max(0, Math.min(1, (now - wStart) / LILY.white.durationMs));
        drawBloom(wCtx, wImg, LILY.bloomFrom + (1 - LILY.bloomFrom) * wT);
        if (wT < 1) active = true;
        else wDone = true;
      }

      if (rImg && rCtx && !rDone) {
        const rT = Math.max(0, Math.min(1, (now - rStart) / LILY.red.durationMs));
        drawBloom(rCtx, rImg, LILY.bloomFrom + (1 - LILY.bloomFrom) * rT);
        if (rT < 1) active = true;
        else rDone = true;
      }

      if (active) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        checkBloomComplete();
      }
    };

    const ensureLoop = () => {
      if (!raf && !cancelled) raf = requestAnimationFrame(tick);
    };

    if (whiteAtlas && wCtx) {
      loadDecodedImage(whiteAtlas.src, "high").then((img) => {
        if (cancelled) return;
        if (!img) {
          wFailed = true;
          checkBloomComplete();
          return;
        }
        wImg = img;
        if (reduce) {
          drawBloom(wCtx, img, 1);
          setWhiteReady(true);
          wDone = true;
          checkBloomComplete();
          return;
        }
        drawBloom(wCtx, img, LILY.bloomFrom);
        setWhiteReady(true);
        wStart = performance.now() + LILY.white.delayMs;
        ensureLoop();
      });
    } else {
      wFailed = true;
    }

    if (redAtlas && rCtx) {
      loadDecodedImage(redAtlas.src).then((img) => {
        if (cancelled) return;
        if (!img) {
          rFailed = true;
          checkBloomComplete();
          return;
        }
        rImg = img;
        if (reduce) {
          drawBloom(rCtx, img, 1);
          setRedReady(true);
          rDone = true;
          checkBloomComplete();
          return;
        }
        drawBloom(rCtx, img, LILY.bloomFrom);
        setRedReady(true);
        const now = performance.now();
        // Giữ tối thiểu độ trễ 450ms sau khi hoa trắng bắt đầu, hoặc chạy ngay nếu atlas tải muộn hơn
        rStart = wStart ? Math.max(now, wStart + LILY.red.delayMs) : now + LILY.red.delayMs;
        ensureLoop();
      });
    } else {
      rFailed = true;
    }

    checkBloomComplete();

    const safetyTimer = window.setTimeout(() => {
      if (cancelled) return;
      preloadDone = true;
      bloomDone = true;
      triggerExit(true);
    }, MAX_WAIT_MS);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(holdTimer);
      window.clearTimeout(safetyTimer);
    };
  }, [ready, complete, whiteAtlas, redAtlas]);

  // Hoàn tất khi hiệu ứng blur/opacity (1500ms + 160ms delay) kết thúc.
  useEffect(() => {
    if (!leaving) return;
    const node = rootRef.current;
    if (!node) {
      complete();
      return;
    }
    const animations = typeof node.getAnimations === "function" ? node.getAnimations() : [];
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      animations.length === 0
    ) {
      complete();
      return;
    }
    const fallback = window.setTimeout(complete, 1850);
    return () => window.clearTimeout(fallback);
  }, [leaving, complete]);

  if (!loader.enabled || ready) return null;

  return (
    <div
      ref={rootRef}
      data-tone="light"
      data-leaving={leaving ? "true" : "false"}
      role="status"
      aria-live="polite"
      aria-busy={!leaving}
      aria-label={loader.label}
      onTransitionEnd={(event) => {
        if (event.target === rootRef.current && event.propertyName === "opacity" && leaving) {
          complete();
        }
      }}
      className="page-loader fixed inset-0 z-[60] flex justify-center bg-cream-deep text-tone-fg"
    >
      <div className="relative flex h-full w-full max-w-column flex-col items-center justify-center overflow-hidden bg-cream px-gutter shadow-lift">
        {paperCream ? (
          <Image
            src={paperCream.src}
            alt=""
            fill
            priority
            sizes={`(max-width: ${artboard.column}) 100vw, ${artboard.column}`}
            className="pointer-events-none object-cover"
          />
        ) : null}

        <div className="page-loader__content relative z-10 flex w-full max-w-[16rem] flex-col items-center gap-stack">
          {/* Cặp hoa ly nở từ 2 nụ (lily-bloom) */}
          <div aria-hidden className="relative aspect-square w-full">
            <span className="absolute top-[2%] left-[2%] block aspect-square w-[78%]">
              {whitePoster && !whiteReady ? (
                <Image
                  src={whitePoster.src}
                  alt=""
                  width={whitePoster.width ?? 256}
                  height={whitePoster.height ?? 256}
                  sizes="200px"
                  loading="eager"
                  className="h-full w-full object-contain"
                />
              ) : null}
              <canvas
                ref={whiteCanvasRef}
                width={LILY.cell}
                height={LILY.cell}
                className="absolute inset-0 h-full w-full object-contain"
                style={{ opacity: whiteReady ? 1 : 0 }}
              />
            </span>

            <span className="absolute right-[2%] bottom-[4%] block aspect-square w-[64%]">
              {redPoster && !redReady ? (
                <Image
                  src={redPoster.src}
                  alt=""
                  width={redPoster.width ?? 256}
                  height={redPoster.height ?? 256}
                  sizes="170px"
                  loading="eager"
                  className="h-full w-full object-contain"
                />
              ) : null}
              <canvas
                ref={redCanvasRef}
                width={LILY.cell}
                height={LILY.cell}
                className="absolute inset-0 h-full w-full object-contain"
                style={{ opacity: redReady ? 1 : 0 }}
              />
            </span>
          </div>

          <div className="flex flex-col items-center gap-tight text-center">
            <p className="font-display text-h4 tracking-[0.06em] text-ink">
              {hero.title} · {hero.date}
            </p>

            <div
              role="progressbar"
              aria-label={loader.label}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-tight h-[2px] w-40 overflow-hidden rounded-full bg-line/20"
            >
              <div
                className="h-full w-full origin-left bg-crimson transition-transform duration-fast ease-glow"
                style={{ transform: `scaleX(${Math.max(0.06, progress / 100)})` }}
              />
            </div>

            <p className="text-eyebrow tracking-[0.2em] text-tone-muted uppercase">
              {loader.status} {progress}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Hoà hai khung liền kề trong atlas 121 khung (source-over + lighter). */
function drawBloom(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  progress: number,
) {
  const { cell, columns, frames } = LILY;
  const position = Math.max(0, Math.min(1, progress)) * (frames - 1);
  const index = Math.floor(position);
  const mix = position - index;

  ctx.clearRect(0, 0, cell, cell);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1 - mix;
  ctx.drawImage(
    atlas,
    (index % columns) * cell,
    Math.floor(index / columns) * cell,
    cell,
    cell,
    0,
    0,
    cell,
    cell,
  );
  if (mix > 0) {
    const next = index + 1;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = mix;
    ctx.drawImage(
      atlas,
      (next % columns) * cell,
      Math.floor(next / columns) * cell,
      cell,
      cell,
      0,
      0,
      cell,
      cell,
    );
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

function waitForImageElement(img: HTMLImageElement): Promise<void> {
  if (img.complete) {
    if (img.naturalWidth > 0 && typeof img.decode === "function") {
      return img.decode().catch(() => undefined);
    }
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const done = () => {
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", done);
      resolve();
    };
    const onLoad = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => undefined).finally(done);
      } else {
        done();
      }
    };
    img.addEventListener("load", onLoad, { once: true });
    img.addEventListener("error", done, { once: true });
  });
}

function loadDecodedImage(
  src: string,
  priority?: "high" | "low",
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    if (priority) img.fetchPriority = priority;
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => undefined).finally(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
