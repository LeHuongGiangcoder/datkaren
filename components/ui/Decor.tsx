import Image from "next/image";
import type { ReactNode } from "react";

import type { DecorPlacement } from "@/content/client";
import { artboard } from "@/content/theme";
import { element, sprite } from "@/lib/assets";

import { BirdBranchArt } from "./BirdBranchArt";
import { MotionArt } from "./MotionArt";

/**
 * Một hoạ tiết rời của khách, đặt lên nền section.
 *
 * `aria-hidden` và không bắt chuột — chúng không mang nghĩa gì, chỉ để nhìn.
 * Ngoại lệ: hoạ tiết mang chữ (`children`, vd. chữ trên biển chim cầm) thì
 * trình đọc màn hình vẫn phải đọc được chữ đó. Vị trí và bề rộng viết bằng utility của Tailwind trong `at` (ví dụ
 * `"top-[6%] -left-[4%] w-[28%]"`), nên đặt lại hoạ tiết là sửa một chuỗi
 * trong content/client.ts chứ không phải sửa component.
 *
 * Ba lớp lồng nhau, mỗi lớp giữ một `transform` riêng nên không cái nào đè
 * cái nào:
 *   ngoài — vị trí (`at`), trôi parallax, bay vào (`flyIn`, GSAP ở Motion.tsx)
 *   giữa  — góc xoay / lật
 *   trong — lắc lư (`sway`, CSS lặp vô hạn) hoặc hoạt cảnh thật (`motion`)
 *
 * `motion` thay ảnh tĩnh bằng chim đập cánh / hoa nở vẽ từ atlas nhiều khung
 * hình (xem MotionArt.tsx); ảnh tĩnh `name` vẫn là khung chuẩn và chỗ dựa.
 *
 * `opacity` mặc định là 1 và PHẢI giữ nguyên trừ khi người dùng yêu cầu hạ.
 * Xem "Ba luật thiết kế" trong CLAUDE.md: hoạ tiết mờ chìm vào nền là lỗi
 * hay gặp nhất — muốn dịu hơn thì xuất file màu nhạt hơn, đừng hạ opacity.
 */
export function Decor({
  name,
  at,
  rotate = 0,
  flip = false,
  opacity = 1,
  sway = false,
  motion,
  phase,
  flyIn,
  parallax,
  hideOnMobile,
  priority = false,
  children,
}: DecorPlacement & { priority?: boolean; children?: ReactNode }) {
  const art = element(name);
  if (!art) return null;

  const motionAtlas = motion ? sprite(MOTION_ATLAS[motion].atlas) : null;
  const motionPoster = motion ? sprite(MOTION_ATLAS[motion].poster) : null;

  const transform = [rotate ? `rotate(${rotate}deg)` : "", flip ? "scaleX(-1)" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      aria-hidden={children ? undefined : true}
      data-parallax={parallax || undefined}
      data-fly={flyIn ? (flyIn.on ?? "open") : undefined}
      data-fly-x={flyIn?.x}
      data-fly-y={flyIn?.y}
      className={[
        "pointer-events-none absolute z-[1] select-none",
        hideOnMobile ? "hidden md:block" : "",
        at,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ opacity: flyIn ? undefined : opacity }}
    >
      <span className="block" style={{ transform: transform || undefined }}>
        <span className={sway ? "block origin-top animate-sway" : "block"}>
          {motion === "bird-branch" && motionAtlas ? (
            <BirdBranchArt art={art} atlas={motionAtlas} sizes={sizesFor(at)} priority={priority} />
          ) : motion && motion !== "bird-branch" && motionAtlas ? (
            <MotionArt
              kind={motion}
              art={art}
              atlas={motionAtlas}
              poster={motionPoster}
              sizes={sizesFor(at)}
              priority={priority}
              phase={phase}
            >
              {children}
            </MotionArt>
          ) : (
            <span className="relative block">
              <Image
                src={art.src}
                alt=""
                width={art.width ?? 600}
                height={art.height ?? 600}
                sizes={sizesFor(at)}
                priority={priority}
                className="h-auto w-full"
              />
              {children}
            </span>
          )}
        </span>
      </span>
    </span>
  );
}

/** Tên atlas (và poster) trong brand/sprites cho từng loại hoạt cảnh. */
const MOTION_ATLAS: Record<NonNullable<DecorPlacement["motion"]>, { atlas: string; poster?: string }> = {
  "bird-card": { atlas: "bird-card-flight" },
  "bird-branch": { atlas: "bird-branch-head" },
  swallow: { atlas: "swallow-flight" },
  "lily-white": { atlas: "lily-white-bloom", poster: "lily-white-half" },
  "lily-red": { atlas: "lily-red-bloom", poster: "lily-red-half" },
};

/** Đọc bề rộng `w-[NN%]` trong `at` để trình duyệt tải đúng cỡ ảnh. */
function sizesFor(at: string): string {
  const match = at.match(/(?:^|\s)w-\[([\d.]+)%\]/);
  const share = match ? Math.min(Number(match[1]), 110) / 100 : 0.4;
  return `(max-width: ${artboard.column}) ${Math.ceil(share * 100)}vw, calc(${artboard.column} * ${share.toFixed(2)})`;
}
