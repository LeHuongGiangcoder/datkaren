import Image from "next/image";

import type { DecorPlacement } from "@/content/client";
import { artboard } from "@/content/theme";
import { element } from "@/lib/assets";

/**
 * Một hoạ tiết rời của khách, đặt lên nền section.
 *
 * Luôn `aria-hidden` và không bắt chuột — chúng không mang nghĩa gì, chỉ để
 * nhìn. Vị trí và bề rộng viết bằng utility của Tailwind trong `at` (ví dụ
 * `"top-[6%] -left-[4%] w-[28%]"`), nên đặt lại hoạ tiết là sửa một chuỗi
 * trong content/client.ts chứ không phải sửa component.
 *
 * Góc xoay / lật nằm ở lớp ngoài, lắc lư (`sway`) nằm ở lớp trong, nên một
 * nhành lá vừa xoay nghiêng vừa đung đưa được mà không cái nào đè cái nào.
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
  parallax,
  hideOnMobile,
  priority = false,
}: DecorPlacement & { priority?: boolean }) {
  const art = element(name);
  if (!art) return null;

  const transform = [rotate ? `rotate(${rotate}deg)` : "", flip ? "scaleX(-1)" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      aria-hidden
      data-parallax={parallax || undefined}
      className={[
        "pointer-events-none absolute -z-10 select-none",
        hideOnMobile ? "hidden md:block" : "",
        at,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ opacity, transform: transform || undefined }}
    >
      <span className={sway ? "block origin-top animate-sway" : "block"}>
        <Image
          src={art.src}
          alt=""
          width={art.width ?? 600}
          height={art.height ?? 600}
          sizes={sizesFor(at)}
          priority={priority}
          className="h-auto w-full"
        />
      </span>
    </span>
  );
}

/** Đọc bề rộng `w-[NN%]` trong `at` để trình duyệt tải đúng cỡ ảnh. */
function sizesFor(at: string): string {
  const match = at.match(/(?:^|\s)w-\[([\d.]+)%\]/);
  const share = match ? Math.min(Number(match[1]), 110) / 100 : 0.4;
  return `(max-width: ${artboard.column}) ${Math.ceil(share * 100)}vw, calc(${artboard.column} * ${share.toFixed(2)})`;
}
