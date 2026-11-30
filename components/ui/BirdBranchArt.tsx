"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import type { Asset } from "@/lib/assets";

/**
 * Chim đậu trên cành hoa: quay đầu về phía khách, hót một tiếng rồi quay lại,
 * 4.8s một vòng, lặp mãi. Dùng qua `Decor` với `motion: "bird-branch"`.
 *
 * Chỉ vùng đầu (`REGION`) đổi theo khung hình; thân, cành, hoa và chim nhỏ là
 * ảnh tĩnh `art` vẽ một lần. Cả hai nằm chung một canvas đúng cỡ ảnh gốc, vì
 * tách thành hai lớp sẽ lộ đường nối quanh đầu chim khi co theo màn hình.
 *
 * Số đo và nhịp lấy từ brand/design-source/bird-head-turn-asset-kit
 * (animation.json); atlas rút gọn dựng bằng scripts/build-bird-head.mjs. Nhịp
 * đã có easing sẵn — không thêm easing, không hoà hai khung (đầu sẽ bị bóng ma).
 *
 * Giảm chuyển động: đứng yên như ảnh tĩnh, vì đây là chuyển động phụ lặp lại.
 */

/** Vùng đầu chim trên ảnh tĩnh, tính bằng px của ảnh gốc 1419×1109. */
const REGION = { x: 930, y: 170, w: 320, h: 250 };
const COLUMNS = 7;
const FPS = 30;

const hold = (frame: number, count: number) => Array<number>(count).fill(frame);
const run = (from: number, to: number) =>
  Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * Math.sign(to - from));

/** Khung atlas theo từng nhịp 1/30s: 0–27 là quay đầu 0→45°, 28–35 là mở mỏ. */
const SEQUENCE = [
  ...hold(0, 20), //  đứng yên
  ...run(0, 27), //   quay về phía khách
  ...hold(27, 8), //  nhìn
  ...run(28, 35), //  mở mỏ
  ...hold(35, 4), //  hót
  ...run(34, 28), //  khép mỏ
  ...hold(27, 13), // nhìn
  ...run(26, 8), //   quay lại (chậm hơn lượt đi một nhịp)
  ...run(8, 0),
  ...hold(0, 28), //  đứng yên
];

type Props = {
  /** Ảnh tĩnh: khung chuẩn, phần không chuyển động, và chỗ dựa khi lỗi. */
  art: Asset;
  /** Atlas vùng đầu. */
  atlas: Asset;
  sizes: string;
  priority?: boolean;
};

function load(src: string, signal: AbortSignal) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    signal.addEventListener("abort", () => {
      img.onload = null;
      img.onerror = null;
    });
    img.src = src;
  });
}

export function BirdBranchArt({ art, atlas, sizes, priority }: Props) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = wrapRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (!node || !ctx || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const abort = new AbortController();
    let head: HTMLImageElement | null = null;
    let visible = false;
    let raf = 0;
    let previous = 0;
    let elapsed = 0;
    let drawn = -1;

    const tick = (now: number) => {
      raf = 0;
      // Đồng hồ chỉ chạy khi đang nhìn thấy: cuộn đi rồi quay lại thì chim làm tiếp.
      if (previous) elapsed += now - previous;
      previous = now;
      const frame = SEQUENCE[Math.floor((elapsed * FPS) / 1000) % SEQUENCE.length];
      if (head && frame !== drawn) {
        const { x, y, w, h } = REGION;
        ctx.clearRect(x, y, w, h);
        ctx.drawImage(head, (frame % COLUMNS) * w, Math.floor(frame / COLUMNS) * h, w, h, x, y, w, h);
        drawn = frame;
      }
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      previous = 0;
      if (head && visible && !document.hidden) raf = requestAnimationFrame(tick);
    };

    // Chim nằm cuối trang: chờ khách cuộn tới gần mới tải.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        Promise.all([load(art.src, abort.signal), load(atlas.src, abort.signal)])
          .then(([base, loaded]) => {
            if (abort.signal.aborted) return;
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.drawImage(base, 0, 0);
            head = loaded;
            setReady(true);
            sync();
          })
          .catch(() => {
            /* Không tải được thì ảnh tĩnh vẫn đang hiện — không cần làm gì. */
          });
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(node);

    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    onScreen.observe(node);
    document.addEventListener("visibilitychange", sync);

    return () => {
      abort.abort();
      near.disconnect();
      onScreen.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(raf);
    };
  }, [art.src, atlas.src]);

  const width = art.width ?? 1419;
  const height = art.height ?? 1109;

  return (
    <span ref={wrapRef} className="relative block">
      <Image
        src={art.src}
        alt=""
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        className={`block h-auto w-full ${ready ? "invisible" : ""}`}
      />
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        aria-hidden
        className={`absolute inset-0 h-full w-full ${ready ? "" : "invisible"}`}
      />
    </span>
  );
}
