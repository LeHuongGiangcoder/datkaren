"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useExperience } from "@/components/experience/ExperienceProvider";
import type { MotionKind } from "@/content/client";
import type { Asset } from "@/lib/assets";

/**
 * Hoạ tiết có chuyển động thật, vẽ bằng canvas từ một atlas nhiều khung hình
 * (xem thư mục brand/sprites). Dùng qua `Decor` với tuỳ chọn `motion`.
 *
 *   swallow     8 khung, một chu kỳ đập cánh 640ms, lặp mãi
 *   bird-card   rig bốn lớp (cánh xa, thân + biển, cánh gần, vùng giấu cánh), hai cánh xoay quanh
 *               vai liên tục, 1.2s một nhịp, lặp mãi
 *   lily-white  121 khung, nở nốt từ khung hé nửa chừng trong 0.9s rồi giữ khung cuối
 *   lily-red    như trên, 0.85s và trễ 0.15s so với hoa trắng
 *
 * Ảnh tĩnh `art` của hoạ tiết vẫn là chỗ dựa: hộp của nó là khung chuẩn để đặt
 * canvas (`FIT`), nên đổi `at` trong content/client.ts là hoạ tiết động dời
 * theo, và nếu atlas không tải được thì ảnh tĩnh hiện ra thay thế.
 *
 * Giảm chuyển động (prefers-reduced-motion): chim đứng yên ở khung cánh giương
 * cao, hoa hiện ngay khung đã nở — không có gì chạy. Đây là chuyển động phụ,
 * khác với màn mở thiệp (xem CLAUDE.md).
 */

/**
 * Vị trí canvas trong hộp của ảnh tĩnh, tính bằng tỉ lệ (0–1) của chiều rộng
 * và chiều cao ảnh tĩnh. Đo một lần bằng cách chồng khung hình của kit lên ảnh
 * tĩnh: én căn theo mỏ và chóp đuôi, hoa ly căn theo hộp bao của khung đã nở.
 * Thay ảnh tĩnh hoặc atlas khác thì phải đo lại.
 */
const FIT: Record<MotionKind, { left: number; top: number; width: number }> = {
  "bird-card": { left: 0, top: 0, width: 1 },
  swallow: { left: -0.0997, top: -0.0264, width: 1.2295 },
  "lily-white": { left: -0.0887, top: -0.2252, width: 1.2034 },
  "lily-red": { left: -0.1655, top: -0.0916, width: 1.2398 },
};

/** Kích thước một khung hình trong atlas. */
const CELL: Record<MotionKind, { w: number; h: number }> = {
  "bird-card": { w: 1000, h: 667 },
  swallow: { w: 384, h: 512 },
  "lily-white": { w: 256, h: 256 },
  "lily-red": { w: 256, h: 256 },
};

const SWALLOW = { cycleMs: 920, frames: 8, columns: 4 };
/**
 * Rig của chim cầm biển — theo brand/design-source/bird-flight-kit, riêng cánh
 * gần dời khớp về đúng gốc cánh và xoay ít hơn kit, nếu không cánh hạ xuống là
 * rời khỏi vai (atlas cũng được vá vai, xem scripts/build-bird-rig.mjs). `pivot` là khớp vai theo px của khung 1000×667.
 * `bob`: cả con chim (và chữ trên biển) nhấp nhô ±% chiều cao theo nhịp cánh.
 */
const BIRD_CARD = {
  cycleMs: 1200,
  bob: 0.6,
  far: { row: 0, pivot: [598, 277], turn: 82, lag: 0.045 },
  near: { row: 2, pivot: [486, 259], turn: -58, lag: 0 },
} as const;
const LILY = { frames: 121, columns: 11 };
/**
 * Hoa không nở từ nụ: bắt đầu ở khung đã hé nửa chừng (`BLOOM_FROM`, khung 54
 * của 121 — cũng là ảnh poster `lily-*-half` hiện trong lúc chờ atlas) rồi nở
 * nốt phần còn lại. Thời lượng là cho đoạn còn lại đó.
 */
const BLOOM_FROM = 0.45;
const BLOOM: Record<"lily-white" | "lily-red", { durationMs: number; delayMs: number }> = {
  "lily-white": { durationMs: 900, delayMs: 0 },
  "lily-red": { durationMs: 850, delayMs: 150 },
};

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Vẽ khung `index` của atlas lưới vào canvas, thay hẳn nội dung cũ. */
function drawFrame(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  cell: { w: number; h: number },
  columns: number,
  index: number,
) {
  ctx.clearRect(0, 0, cell.w, cell.h);
  ctx.drawImage(
    atlas,
    (index % columns) * cell.w,
    Math.floor(index / columns) * cell.h,
    cell.w,
    cell.h,
    0,
    0,
    cell.w,
    cell.h,
  );
}

/**
 * Vẽ chim cầm biển ở pha `p` (0–1). Vẽ ngược từ lớp trên xuống: cánh gần, khoét
 * đi phần lẩn dưới lông sườn (hàng 3 của atlas, đứng yên theo thân), rồi lót
 * thân + biển và cánh xa xuống dưới bằng `destination-over`.
 */
function drawBirdCard(
  ctx: CanvasRenderingContext2D,
  rig: HTMLImageElement,
  cell: { w: number; h: number },
  p: number,
) {
  const { w, h } = cell;
  const layer = (row: number) => ctx.drawImage(rig, 0, row * h, w, h, 0, 0, w, h);
  const wing = ({ row, pivot, turn, lag }: (typeof BIRD_CARD)["far" | "near"]) => {
    const raw = (1 - Math.cos(2 * Math.PI * p)) / 2 + lag * Math.sin(2 * Math.PI * p);
    const q = Math.max(0, Math.min(1, raw));
    ctx.save();
    ctx.translate(pivot[0], pivot[1]);
    ctx.rotate((turn * q * Math.PI) / 180);
    ctx.scale(1 - 0.22 * q, 1 - 0.13 * q);
    ctx.translate(-pivot[0], -pivot[1]);
    layer(row);
    ctx.restore();
  };
  ctx.clearRect(0, 0, w, h);
  wing(BIRD_CARD.near);
  ctx.globalCompositeOperation = "destination-out";
  layer(3);
  ctx.globalCompositeOperation = "destination-over";
  layer(1);
  wing(BIRD_CARD.far);
  ctx.globalCompositeOperation = "source-over";
}

/**
 * Vẽ tiến độ nở `progress` (0–1) của hoa: hoà hai khung liền kề. Kit đã nội
 * suy sẵn 121 khung với timing và easing bên trong, nên KHÔNG thêm easing nào
 * nữa ở đây. Cộng màu kiểu `lighter` để chỗ trong suốt không làm tối viền.
 */
function drawBloom(
  ctx: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  cell: { w: number; h: number },
  progress: number,
) {
  const position = Math.max(0, Math.min(1, progress)) * (LILY.frames - 1);
  const index = Math.floor(position);
  const mix = position - index;
  ctx.clearRect(0, 0, cell.w, cell.h);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1 - mix;
  ctx.drawImage(
    atlas,
    (index % LILY.columns) * cell.w,
    Math.floor(index / LILY.columns) * cell.h,
    cell.w,
    cell.h,
    0,
    0,
    cell.w,
    cell.h,
  );
  if (mix > 0) {
    const next = index + 1;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = mix;
    ctx.drawImage(
      atlas,
      (next % LILY.columns) * cell.w,
      Math.floor(next / LILY.columns) * cell.h,
      cell.w,
      cell.h,
      0,
      0,
      cell.w,
      cell.h,
    );
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}

type Props = {
  kind: MotionKind;
  /** Ảnh tĩnh của hoạ tiết: khung chuẩn để đặt canvas, và chỗ dựa khi lỗi. */
  art: Asset;
  /** Atlas các khung hình. */
  atlas: Asset;
  /** Ảnh hiện trong lúc chờ atlas tải (hoa hé nửa chừng — khung bắt đầu nở). */
  poster?: Asset | null;
  sizes: string;
  priority?: boolean;
  /** 0–1: lệch pha chu kỳ đập cánh, để hai con chim không vỗ đồng loạt. */
  phase?: number;
  /** Nội dung gắn lên hoạ tiết (chữ trên biển), chuyển động cùng nó. */
  children?: ReactNode;
};

export function MotionArt({ kind, art, atlas, poster, sizes, priority, phase = 0, children }: Props) {
  const { opened } = useExperience();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const atlasRef = useRef<HTMLImageElement | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  /** Hoa chỉ nở một lần: chốt lại ngay khi đủ điều kiện, không bao giờ nhả. */
  const [started, setStarted] = useState(false);

  const cell = CELL[kind];
  const fit = FIT[kind];
  const isBloom = kind === "lily-white" || kind === "lily-red";

  // Tải atlas, vẽ khung đầu tiên ngay trong lúc tải xong (trước khi lộ canvas).
  useEffect(() => {
    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => {
      if (cancelled) return;
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) {
        setFailed(true);
        return;
      }
      atlasRef.current = img;
      if (kind === "swallow") drawFrame(ctx, img, cell, SWALLOW.columns, 0);
      else if (kind === "bird-card") drawBirdCard(ctx, img, cell, 0);
      else drawBloom(ctx, img, cell, BLOOM_FROM);
      setReady(true);
    };
    img.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    // Chim cầm biển nằm sâu dưới trang: chờ khách cuộn tới gần mới tải.
    const node = wrapRef.current;
    if (kind === "bird-card" && node && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer?.disconnect();
          img.src = atlas.src;
        },
        { rootMargin: "150% 0px" },
      );
      observer.observe(node);
    } else {
      img.src = atlas.src;
    }
    return () => {
      cancelled = true;
      observer?.disconnect();
      img.onload = null;
      img.onerror = null;
    };
  }, [atlas.src, kind, cell]);

  // Chỉ chạy khi hoạ tiết đang ở trong màn hình.
  useEffect(() => {
    const node = wrapRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.01,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Chốt thời điểm bắt đầu nở: atlas sẵn sàng + thiệp đã mở + đang trong màn hình.
  if (isBloom && !started && ready && opened && visible) setStarted(true);

  // Én: đập cánh lặp mãi, dừng khi ra khỏi màn hình hoặc chuyển tab.
  useEffect(() => {
    if (kind !== "swallow" || !ready) return;
    const ctx = canvasRef.current?.getContext("2d");
    const img = atlasRef.current;
    if (!ctx || !img || prefersReducedMotion()) return; // đứng yên ở khung 0

    let raf = 0;
    let lastFrame = -1;
    const tick = (now: number) => {
      raf = 0;
      const frame = Math.floor((((now / SWALLOW.cycleMs + phase) % 1) + 1) % 1 * SWALLOW.frames);
      if (frame !== lastFrame) {
        lastFrame = frame;
        drawFrame(ctx, img, cell, SWALLOW.columns, frame);
      }
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const resume = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [kind, ready, visible, phase, cell]);

  // Chim cầm biển: hai cánh xoay liên tục, dừng khi ra khỏi màn hình hoặc chuyển tab.
  useEffect(() => {
    if (kind !== "bird-card" || !ready) return;
    const node = wrapRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    const img = atlasRef.current;
    if (!node || !ctx || !img || prefersReducedMotion()) return; // đứng yên, cánh giương

    let raf = 0;
    const tick = (now: number) => {
      raf = 0;
      const p = (now / BIRD_CARD.cycleMs + phase) % 1;
      drawBirdCard(ctx, img, cell, p);
      node.style.transform = `translateY(${(-BIRD_CARD.bob * Math.cos(2 * Math.PI * p)).toFixed(3)}%)`;
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const resume = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick);
    };
    resume();
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [kind, ready, visible, phase, cell]);

  // Hoa ly: nở một lần rồi giữ khung cuối.
  useEffect(() => {
    if (!isBloom || !started) return;
    const ctx = canvasRef.current?.getContext("2d");
    const img = atlasRef.current;
    if (!ctx || !img) return;
    if (prefersReducedMotion()) {
      drawBloom(ctx, img, cell, 1);
      return;
    }
    const { durationMs, delayMs } = BLOOM[kind as "lily-white" | "lily-red"];
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - t0 - delayMs) / durationMs));
      drawBloom(ctx, img, cell, BLOOM_FROM + (1 - BLOOM_FROM) * t);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    // Rời tab giữa chừng thì nhảy thẳng tới khung cuối, như kit đề nghị.
    const onHide = () => {
      if (!document.hidden) return;
      cancelAnimationFrame(raf);
      drawBloom(ctx, img, cell, 1);
    };
    raf = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [isBloom, started, kind, cell]);

  const box = { left: pct(fit.left), top: pct(fit.top), width: pct(fit.width) };
  // Én: ảnh tĩnh (cánh giương cao) hiện cho tới khi canvas sẵn sàng, rồi ẩn đi.
  // Hoa: ảnh tĩnh đã nở chỉ hiện khi atlas lỗi; chờ thì hiện khung hé nửa (poster).
  const showStatic = failed || (!isBloom && !ready);

  return (
    <span ref={wrapRef} className="relative block">
      <Image
        src={art.src}
        alt=""
        width={art.width ?? 600}
        height={art.height ?? 600}
        sizes={sizes}
        priority={priority}
        className={`block h-auto w-full ${showStatic ? "" : "invisible"}`}
      />
      {isBloom && poster && !ready && !failed ? (
        <Image
          src={poster.src}
          alt=""
          width={poster.width ?? 256}
          height={poster.height ?? 256}
          sizes={sizes}
          priority={priority}
          className="absolute h-auto"
          style={box}
        />
      ) : null}
      {failed ? null : (
        <canvas
          ref={canvasRef}
          width={cell.w}
          height={cell.h}
          aria-hidden
          className="absolute h-auto"
          style={{ ...box, aspectRatio: `${cell.w} / ${cell.h}`, opacity: ready ? 1 : 0 }}
        />
      )}
      {children}
    </span>
  );
}
