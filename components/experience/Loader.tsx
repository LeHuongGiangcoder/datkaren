"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { useExperience } from "@/components/experience/ExperienceProvider";
import { couple, hero, loader } from "@/content/client";
import { element, sprite } from "@/lib/assets";

/** Thời gian tối thiểu giữ màn loader (ms) để tránh nháy khi ảnh đã nằm trong cache. */
const MIN_DISPLAY_MS = 550;
/** Giới hạn an toàn (ms) để mạng chậm hay lỗi không bao giờ kẹt khách ngoài loader. */
const MAX_WAIT_MS = 8000;

/**
 * Màn loader mở đầu: dùng sẵn các hoạ tiết của bộ thiệp (khung oval, chữ tên
 * viết tay, hoa ly trắng/đỏ, chim én) để hiển thị trong lúc preload toàn bộ ảnh
 * của Hero, sprite chim én, nền giấy nối xuống section Thời gian và web font.
 *
 * Chỉ khi xong (hoặc quá ngưỡng an toàn) mới mờ dần và nhả `finishPreload()`,
 * lúc đó `ExperienceProvider` mở khoá cuộn và kích hoạt hiệu ứng vào Hero.
 */
export function Loader() {
  const { ready, finishPreload } = useExperience();
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);

  const frame = element("frame-oval");
  const names = element("names-script");
  const lilyWhite = element("lily-white");
  const lilyRed = element("lily-red");
  const swallow = element("swallow");

  const complete = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    finishPreload();
  }, [finishPreload]);

  const beginExit = useCallback(() => {
    setProgress(100);
    setLeaving(true);
  }, []);

  useEffect(() => {
    if (!loader.enabled) {
      complete();
      return;
    }
    if (ready) return;

    let cancelled = false;
    const startedAt = performance.now();
    const tasks: Promise<void>[] = [];

    // 1. Theo dõi trực tiếp các thẻ <img> đã render trong Hero, mép nối Thời gian và Intro
    //    để khớp đúng URL /_next/image theo DPR và kích thước màn hình hiện tại.
    const targets = document.querySelectorAll<HTMLImageElement>(
      "#hero img, #thong-tin > div:first-child img, #thong-tin > .artboard > span:nth-child(-n+3) img, [role='dialog'] img",
    );

    targets.forEach((img) => {
      if (img.loading === "lazy") img.loading = "eager";
      tasks.push(waitForImageElement(img));
    });

    // 2. Preload atlas chim én cho canvas MotionArt trong Hero.
    const swallowAtlas = sprite("swallow-flight");
    if (swallowAtlas) {
      tasks.push(preloadUrl(swallowAtlas.src));
    }

    // 3. Đợi web font (Foresta Monesta + Montserrat) sẵn sàng để chữ Hero không nhảy font.
    if (document.fonts?.ready) {
      tasks.push(document.fonts.ready.then(() => undefined).catch(() => undefined));
    }

    const total = Math.max(tasks.length, 1);
    let finished = 0;

    tasks.forEach((task) => {
      task.finally(() => {
        if (cancelled) return;
        finished += 1;
        setProgress(Math.min(99, Math.round((finished / total) * 100)));
      });
    });

    const safetyTimer = window.setTimeout(() => {
      if (!cancelled) beginExit();
    }, MAX_WAIT_MS);

    Promise.all(tasks).then(() => {
      if (cancelled) return;
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, MIN_DISPLAY_MS - elapsed);
      window.setTimeout(() => {
        if (!cancelled) beginExit();
      }, remaining);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [ready, complete, beginExit]);

  // Hoàn tất khi transition opacity kết thúc — có fallback cho reduced-motion.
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
    const fallback = window.setTimeout(complete, 600);
    return () => window.clearTimeout(fallback);
  }, [leaving, complete]);

  if (!loader.enabled || ready) return null;

  return (
    <div
      ref={rootRef}
      data-tone="dark"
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
      className="page-loader fixed inset-0 z-[60] flex flex-col items-center justify-center bg-wine-deep px-gutter text-ivory"
    >
      <div className="page-loader__glow pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative flex w-full max-w-[18rem] flex-col items-center gap-stack">
        {/* Bó hoa + khung oval + tên viết tay từ chính thư mục brand/elements */}
        <div className="relative flex w-full items-center justify-center">
          {swallow ? (
            <span
              aria-hidden
              className="page-loader__float pointer-events-none absolute -top-[10%] right-[4%] z-20 w-[26%] select-none"
            >
              <Image
                src={swallow.src}
                alt=""
                width={swallow.width ?? 476}
                height={swallow.height ?? 714}
                sizes="120px"
                loading="eager"
                className="h-auto w-full -rotate-12 -scale-x-100"
              />
            </span>
          ) : null}

          {lilyWhite ? (
            <span
              aria-hidden
              className="pointer-events-none absolute top-[14%] left-[2%] z-20 w-[34%] select-none"
            >
              <Image
                src={lilyWhite.src}
                alt=""
                width={lilyWhite.width ?? 416}
                height={lilyWhite.height ?? 368}
                sizes="140px"
                loading="eager"
                className="h-auto w-full"
              />
            </span>
          ) : null}

          {lilyRed ? (
            <span
              aria-hidden
              className="pointer-events-none absolute top-[30%] left-[8%] z-20 w-[20%] select-none"
            >
              <Image
                src={lilyRed.src}
                alt=""
                width={lilyRed.width ?? 242}
                height={lilyRed.height ?? 256}
                sizes="90px"
                loading="eager"
                className="h-auto w-full"
              />
            </span>
          ) : null}

          <div className="relative w-[76%]">
            {frame ? (
              <Image
                src={frame.src}
                alt=""
                width={frame.width ?? 1024}
                height={frame.height ?? 1536}
                sizes="(max-width: 30rem) 58vw, 240px"
                loading="eager"
                fetchPriority="high"
                className="h-auto w-full"
              />
            ) : (
              <div className="aspect-[2/3] w-full rounded-full border border-gold-soft/50 bg-surface" />
            )}

            {names ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[16%]">
                <Image
                  src={names.src}
                  alt={`${couple.groom} & ${couple.bride}`}
                  width={names.width ?? 611}
                  height={names.height ?? 330}
                  sizes="(max-width: 30rem) 42vw, 180px"
                  loading="eager"
                  fetchPriority="high"
                  className="h-auto w-full"
                />
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col items-center gap-tight text-center">
          <p className="font-display text-h4 tracking-[0.06em] text-ivory">
            {hero.title} · {hero.date}
          </p>

          <div
            role="progressbar"
            aria-label={loader.label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-tight h-[2px] w-40 overflow-hidden rounded-full bg-ivory/20"
          >
            <div
              className="h-full w-full origin-left bg-gold-soft transition-transform duration-fast ease-glow"
              style={{ transform: `scaleX(${Math.max(0.06, progress / 100)})` }}
            />
          </div>

          <p className="text-eyebrow tracking-[0.2em] text-sand uppercase">
            {loader.status} {progress}%
          </p>
        </div>
      </div>
    </div>
  );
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

function preloadUrl(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    const done = () => {
      img.onload = null;
      img.onerror = null;
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().catch(() => undefined).finally(done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = src;
  });
}
