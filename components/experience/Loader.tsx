"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { useExperience } from "@/components/experience/ExperienceProvider";
import { hero, loader } from "@/content/client";
import { artboard } from "@/content/theme";
import { background as resolveBackground, sprite } from "@/lib/assets";

/**
 * Bộ motion hoa ly (brand/design-source/lily-bloom): bắt đầu từ khung hé
 * nửa chừng (`BLOOM_FROM = 0.45`, khớp poster `lily-*-half`) để trạng thái mở
 * đầu đã mềm mại, rồi nở nốt tới mãn khai và giữ lại một nhịp trước khi blur.
 */
const LILY = {
  cell: 256,
  columns: 11,
  frames: 121,
  bloomFrom: 0.45,
  white: { durationMs: 1900, delayMs: 0 },
  red: { durationMs: 1850, delayMs: 260 },
} as const;

/** Dừng nhẹ sau khi hoa nở trọn vẹn để khách ngắm cảnh cuối trước khi blur. */
const HOLD_AFTER_BLOOM_MS = 450;
/** Thời gian tối đa chờ preload (ms) để mạng chậm/lỗi không kẹt khách ngoài loader. */
const MAX_WAIT_MS = 9500;

/**
 * Màn loader mở đầu (nền giấy kem sáng `paper-cream`): dùng bộ motion hoa ly
 * nở 121 khung hình (`lily-white-bloom` + `lily-red-bloom`), không mượn frame
 * của Hero. Khi preload xong Hero/mép nối Thời gian và hoa đã nở hết, chờ một
 * nhịp ngắn rồi mờ dần bằng hiệu ứng blur chậm sang Hero.
 */
export function Loader() {
  const { ready, finishPreload } = useExperience();
  const [progress, setProgress] = useState(0);
  const [atlasesReady, setAtlasesReady] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const whiteCanvasRef = useRef<HTMLCanvasElement>(null);
  const redCanvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);

  const paperCream = resolveBackground("paper-cream");
  const whiteAtlas = sprite("lily-white-bloom");
  const whitePoster = sprite("lily-white-half");
  const redAtlas = sprite("lily-red-bloom");
  const redPoster = sprite("lily-red-half");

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

    // 2. Tải 2 atlas hoa ly và nở nốt từ khung hé nửa chừng (0.45 → 1.0).
    const loadLilies = async () => {
      const [wImg, rImg] = await Promise.all([
        whiteAtlas ? loadDecodedImage(whiteAtlas.src) : Promise.resolve(null),
        redAtlas ? loadDecodedImage(redAtlas.src) : Promise.resolve(null),
      ]);
      if (cancelled) return;

      const wCtx = whiteCanvasRef.current?.getContext("2d");
      const rCtx = redCanvasRef.current?.getContext("2d");
      if (wCtx && rCtx) {
        wCtx.imageSmoothingQuality = "high";
        rCtx.imageSmoothingQuality = "high";
      }

      if (!wImg || !rImg || !wCtx || !rCtx) {
        bloomDone = true;
        triggerExit(true);
        return;
      }

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        drawBloom(wCtx, wImg, 1);
        drawBloom(rCtx, rImg, 1);
        setAtlasesReady(true);
        bloomDone = true;
        window.setTimeout(() => triggerExit(true), 350);
        return;
      }

      drawBloom(wCtx, wImg, LILY.bloomFrom);
      drawBloom(rCtx, rImg, LILY.bloomFrom);
      setAtlasesReady(true);

      const t0 = performance.now();
      const tick = (now: number) => {
        if (cancelled) return;
        const wT = Math.max(0, Math.min(1, (now - t0 - LILY.white.delayMs) / LILY.white.durationMs));
        const rT = Math.max(0, Math.min(1, (now - t0 - LILY.red.delayMs) / LILY.red.durationMs));

        drawBloom(wCtx, wImg, LILY.bloomFrom + (1 - LILY.bloomFrom) * wT);
        drawBloom(rCtx, rImg, LILY.bloomFrom + (1 - LILY.bloomFrom) * rT);

        if (wT < 1 || rT < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          bloomDone = true;
          triggerExit();
        }
      };

      raf = requestAnimationFrame(tick);
    };

    loadLilies();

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
            fetchPriority="high"
            sizes={`(max-width: ${artboard.column}) 100vw, ${artboard.column}`}
            className="pointer-events-none object-cover"
          />
        ) : null}

        <div className="page-loader__content relative z-10 flex w-full max-w-[16rem] flex-col items-center gap-stack">
          {/* Cặp hoa ly nở từ trạng thái hé nửa chừng (lily-bloom) */}
          <div aria-hidden className="relative aspect-square w-full">
            <span className="absolute top-[2%] left-[2%] block aspect-square w-[78%]">
              {whitePoster && !atlasesReady ? (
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
                style={{ opacity: atlasesReady ? 1 : 0 }}
              />
            </span>

            <span className="absolute right-[2%] bottom-[4%] block aspect-square w-[64%]">
              {redPoster && !atlasesReady ? (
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
                style={{ opacity: atlasesReady ? 1 : 0 }}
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

function loadDecodedImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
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
