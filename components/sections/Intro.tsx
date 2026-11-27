"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { useExperience } from "@/components/experience/ExperienceProvider";
import { artboard } from "@/content/theme";
import { design, intro } from "@/content/client";
import { background as resolveBackground } from "@/lib/assets";

/**
 * Màn mở thiệp: một cánh cửa burgundy phủ màn hình. Khách chạm cửa hoặc nút
 * "Mở cửa" → cửa từ từ đẩy vào trong quanh bản lề trái → ánh sáng ấm tràn
 * qua khe → sáng dịu phủ màn một lần → tan đi để lộ hero nằm sẵn phía sau.
 *
 * Nhạc bật NGAY trong cú chạm (`startMusic`), vì trình duyệt điện thoại chỉ
 * cho phát nhạc trong thao tác của người dùng. Thiệp chỉ được tính là đã mở
 * (`open()` → khoá cuộn mở ra, chữ hero hiện) khi hoạt cảnh chạy xong.
 *
 * Giảm chuyển động (prefers-reduced-motion): KHÔNG bỏ qua cảnh mở cửa — đây là
 * phần chính của thiệp, nhảy thẳng vào hero thì khách tưởng thiệp lỗi (xem
 * CLAUDE.md). Màn này không có chuyển động phụ lặp lại nào để tắt, nên chạy
 * đủ. Phím Esc vẫn bỏ qua được cho người dùng bàn phím.
 *
 * Chuyển động viết bằng Web Animations ngay trong component, vì nó là một
 * timeline chạy một lần theo cú chạm, không phải hiệu ứng cuộn của Motion.tsx.
 * Nhịp lấy từ bộ kit thiết kế (brand/design-source/door-open/motion-spec.json).
 */

/**
 * Tổng 3.4s, chậm và êm hơn bản gốc của kit (2.1s): cửa đẩy vào trong 2.6s,
 * ánh sáng 3.2s, loé 3.4s. Góc dương = mép phải lùi ra xa người xem, tức cửa
 * đẩy VÀO trong; dừng ở 86° để không lộ mặt sau cánh cửa.
 */
const TIMELINE = {
  door: { duration: 2600, delay: 150, easing: "cubic-bezier(.33,0,.2,1)" },
  shade: { duration: 2200, delay: 200 },
  light: { duration: 3200 },
  flash: { duration: 3400 },
  /** Lưới an toàn: animation kẹt vì lý do gì thì vẫn mở thiệp. */
  guard: 6000,
};

export function Intro() {
  const { opened, open, startMusic } = useExperience();
  const [state, setState] = useState<"closed" | "opening">("closed");

  const leafRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const running = useRef<Animation[]>([]);
  const done = useRef(false);

  /* Màn mở thiệp không dùng SectionWrapper (phủ kín màn hình, nằm ngoài luồng
     cuộn), nên nó tự đọc phần mặt nhìn của mình từ `design`. */
  const spec = design.intro;
  const door = resolveBackground(spec.background);

  /** Kết thúc dù bằng đường nào (chạy xong, bỏ qua, lỗi, chuyển tab) — đúng một lần. */
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    running.current.forEach((a) => a.cancel());
    running.current = [];
    open();
  }, [open]);

  const begin = useCallback(() => {
    if (state !== "closed" || done.current) return;
    startMusic();
    setState("opening");

    const leaf = leafRef.current;
    const shade = shadeRef.current;
    const light = lightRef.current;
    const flash = flashRef.current;
    if (!leaf || !shade || !light || !flash || typeof leaf.animate !== "function") {
      finish();
      return;
    }

    const run = (el: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = el.animate(frames, { fill: "both", ...options });
      animation.finished.catch(() => {});
      running.current.push(animation);
      return animation;
    };

    run(
      leaf,
      [
        { transform: "rotateY(0deg)", offset: 0 },
        { transform: "rotateY(2deg)", offset: 0.12 },
        { transform: "rotateY(30deg)", offset: 0.45 },
        { transform: "rotateY(86deg)", offset: 1 },
      ],
      TIMELINE.door,
    );
    run(shade, [{ opacity: 0 }, { opacity: 0.55 }], TIMELINE.shade);
    run(
      light,
      [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.18 },
        { opacity: 1, offset: 0.7 },
        { opacity: 0, offset: 1 },
      ],
      TIMELINE.light,
    );
    // Một lần sáng dịu duy nhất che chỗ chuyển cửa → hero, không nhấp nháy lặp.
    run(
      flash,
      [
        { opacity: 0, offset: 0 },
        { opacity: 0, offset: 0.4 },
        { opacity: 0.45, offset: 0.55 },
        { opacity: 0.85, offset: 0.68 },
        { opacity: 0.85, offset: 0.76 },
        { opacity: 0, offset: 1 },
      ],
      TIMELINE.flash,
    )
      .finished.then(finish)
      .catch(() => {});
  }, [state, startMusic, finish]);

  // Lưới an toàn, chuyển tab giữa chừng, và phím Esc để bỏ qua.
  useEffect(() => {
    if (opened) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    const onVisibility = () => {
      if (document.hidden && state === "opening") finish();
    };
    const guard = state === "opening" ? window.setTimeout(finish, TIMELINE.guard) : undefined;
    document.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(guard);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [opened, state, finish]);

  // Không có ảnh cửa thì không có gì để mở — vào thẳng thiệp.
  useEffect(() => {
    if (!door) finish();
  }, [door, finish]);

  // Focus vào nút "Mở cửa" để Enter/Space mở được ngay bằng bàn phím.
  useEffect(() => {
    ctaRef.current?.focus({ preventScroll: true });
  }, []);

  if (opened || !door) return null;

  return (
    <div
      data-tone={spec.tone}
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-label={intro.label}
      className="door-intro bg-wine-deep"
    >
      <div className="door-intro__stage">
        <div ref={lightRef} aria-hidden className="door-intro__light" />

        <div aria-hidden className="door-intro__scene">
          <div ref={leafRef} className="door-intro__leaf">
            <Image
              src={door.src}
              alt=""
              fill
              priority
              sizes={`(max-width: ${artboard.column}) 100vw, ${artboard.column}`}
              className="object-cover object-[62%_50%]"
              onError={finish}
            />
            <div ref={shadeRef} className="door-intro__shade" />
          </div>
        </div>

        {/* Chạm bất kỳ đâu trên cửa cũng mở; nút bên dưới là điều khiển chính
            cho bàn phím và trình đọc màn hình, nên vùng này không nhận focus. */}
        <div aria-hidden onClick={begin} className="door-intro__tap absolute inset-0 cursor-pointer" />

        <div
          className="door-intro__cta absolute inset-x-0 flex flex-col items-center gap-stack"
          style={{ bottom: "max(8%, calc(env(safe-area-inset-bottom) + 3rem))" }}
        >
          <span aria-hidden className="door-intro__hint-line" />
          <button
            ref={ctaRef}
            type="button"
            onClick={begin}
            aria-label={intro.label}
            className="min-h-tap min-w-[8rem] rounded-btn border border-champagne/40 bg-wine-deep/40 px-block font-body text-small tracking-[0.12em] text-champagne uppercase backdrop-blur-sm"
          >
            {intro.cta}
          </button>
        </div>
      </div>

      <div ref={flashRef} aria-hidden className="door-intro__flash" />
    </div>
  );
}
