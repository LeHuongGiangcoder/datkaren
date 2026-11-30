"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { motion } from "@/content/theme";

gsap.registerPlugin(ScrollTrigger);

/** Sự kiện phát ra khi khách bấm "Mở thiệp" — ExperienceProvider bắn ra. */
export const OPEN_EVENT = "glow:open";

/**
 * Toàn bộ chuyển động của trang, gom vào một chỗ:
 *
 *   [data-reveal]        hiện dần khi cuộn tới (một batch cho cả trang)
 *   [data-parallax="N"]  trôi chậm hơn trang N% khi cuộn
 *   [data-hero]          hiện khi thiệp được mở, không chờ cuộn
 *   [data-fly="open"]    bay vào khi thiệp được mở (Decor `flyIn`)
 *   [data-fly="scroll"]  bay vào khi cuộn tới (Decor `flyIn` với `on: "scroll"`)
 *
 * Section chỉ cần gắn attribute, không section nào tự gọi GSAP — nhờ vậy
 * chúng vẫn là server component và không có hai hệ animation chạy song song.
 */
export function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Ai tắt hiệu ứng thì hiện hết ngay, không dựng trigger nào.
    if (reduce) {
      // Chim cũng hiện ngay tại chỗ (không bay vào); đập cánh là CSS lặp nên
      // globals.css đã tắt nó khi giảm chuyển động.
      gsap.set("[data-reveal], [data-fly]", { opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.batch("[data-reveal]:not([data-hero])", {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
          for (const node of batch as HTMLElement[]) {
            const delay = Number(node.dataset.revealDelay ?? 0) / 1000;
            gsap.fromTo(
              node,
              { opacity: 0, y: motion.revealDistance },
              {
                opacity: 1,
                y: 0,
                duration: 1,
                ease: "power3.out",
                delay,
                overwrite: "auto",
              },
            );
          }
        },
      });

      /*
        Chim cầm biển: bay ngang vào theo một đường liền, hơi chúc xuống rồi
        ngẩng lên hãm lại đúng chỗ. Ngang, dọc, nghiêng chạy riêng để đường bay
        cong mềm thay vì gãy khúc. Đập cánh là việc của MotionArt, chạy mãi.
      */
      for (const node of gsap.utils.toArray<HTMLElement>('[data-fly="scroll"]')) {
        const startX = Number(node.dataset.flyX ?? 0);
        const startY = Number(node.dataset.flyY ?? 0);
        const dir = startX <= 0 ? 1 : -1;
        ScrollTrigger.create({
          trigger: node,
          start: "top 72%",
          once: true,
          onEnter: () => {
            gsap
              .timeline()
              .set(node, { opacity: 1 })
              .fromTo(
                node,
                { xPercent: startX },
                { xPercent: 0, duration: 2.8, ease: "power2.out" },
                0,
              )
              .fromTo(
                node,
                { yPercent: startY },
                {
                  keyframes: [
                    { yPercent: 7, duration: 1.5, ease: "sine.inOut" },
                    { yPercent: 0, duration: 1.5, ease: "sine.inOut" },
                  ],
                },
                0,
              )
              .fromTo(
                node,
                { rotation: dir * 9 },
                {
                  keyframes: [
                    { rotation: dir * -5, duration: 1.7, ease: "sine.inOut" },
                    { rotation: 0, duration: 1.4, ease: "sine.inOut" },
                  ],
                },
                0,
              );
          },
        });
      }

      for (const node of gsap.utils.toArray<HTMLElement>("[data-parallax]")) {
        gsap.to(node, {
          yPercent: -Number(node.dataset.parallax),
          ease: "none",
          scrollTrigger: {
            trigger: node.closest("section") ?? node,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        });
      }
    });

    /*
      Hero nằm ngay dưới màn mở thiệp nên không bao giờ "cuộn tới" — nó hiện
      theo chính cú chạm mở thiệp. Nếu trang không có màn mở thiệp thì
      ExperienceProvider bắn sự kiện này ngay khi mount.
    */
    const onOpen = () => {
      ctx.add(() => {
        gsap.fromTo(
          "[data-hero]",
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 1.2,
            ease: "power3.out",
            stagger: motion.revealStagger,
            delay: 0.15,
            overwrite: "auto",
          },
        );
        /*
          Hoạ tiết `flyIn` (đôi én ở hero): vừa mở là bay vào chậm rãi theo đường
          lượn có cao có thấp rồi giữ nhịp nhấp nhô tự nhiên tại chỗ thay vì đứng
          cứng. Con sau trễ hơn một nhịp và chu kỳ nhấp nhô lệch nhau để hai con
          không đồng bộ máy móc.
        */
        gsap.utils.toArray<HTMLElement>('[data-fly="open"]').forEach((node, i) => {
          const startX = Number(node.dataset.flyX ?? 0);
          const startY = Number(node.dataset.flyY ?? 0);
          const dir = startX >= 0 ? 1 : -1;
          const hoverX = (i % 2 === 0 ? -1 : 1) * 4;
          const hoverY = 7 + i * 2;
          const hoverRot = (i % 2 === 0 ? 1 : -1) * 2.5;

          const tl = gsap.timeline({ delay: i * 0.25 });
          tl.fromTo(
            node,
            {
              xPercent: startX,
              yPercent: startY,
              rotation: dir * 6,
              opacity: 1,
            },
            {
              keyframes: [
                {
                  xPercent: startX * 0.56,
                  yPercent: startY * 0.42 - 34,
                  rotation: dir * -4,
                  duration: 1.0,
                  ease: "sine.inOut",
                },
                {
                  xPercent: startX * 0.18,
                  yPercent: startY * 0.08 + 24,
                  rotation: dir * 3,
                  duration: 1.05,
                  ease: "sine.inOut",
                },
                {
                  xPercent: -hoverX,
                  yPercent: hoverY,
                  rotation: -hoverRot,
                  duration: 0.8,
                  ease: "sine.out",
                },
              ],
              overwrite: "auto",
            },
          ).to(node, {
            xPercent: hoverX,
            yPercent: -hoverY,
            rotation: hoverRot,
            duration: 2.5 + i * 0.45,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true,
          });
        });

        ScrollTrigger.refresh();
      });
    };

    window.addEventListener(OPEN_EVENT, onOpen);

    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      ctx.revert();
    };
  }, []);

  return null;
}
