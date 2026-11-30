import Image from "next/image";
import type { ReactNode } from "react";

import { Decor } from "./Decor";
import type { ElementName } from "@/content/assets";
import { design, type SectionId } from "@/content/client";
import { artboard as artboardSpec } from "@/content/theme";
import {
  background as resolveBackground,
  divider as resolveDivider,
  mask as resolveMask,
  texture as resolveTexture,
} from "@/lib/assets";

type SectionWrapperProps = {
  /** Khoá tra trong `design` của content/client.ts — quyết định tông, nền, hoạ tiết. */
  section: SectionId;
  /** Dùng khi section tự quản chiều dọc của nó (ví dụ hero cao full màn hình). */
  flush?: boolean;
  /** Bề rộng nội dung: "site" cho layout thường, "prose" cho khối chữ dài. */
  width?: "site" | "prose" | "bleed";
  /**
   * Section là một tấm thiệp theo tỉ lệ artboard (theme.ts): cao theo bề
   * rộng, con đặt bằng toạ độ artboard (xem components/ui/Art.tsx).
   */
  artboard?: boolean;
  /**
   * Cao ít nhất bằng màn hình (100svh). Điện thoại đời mới dài hơn tỉ lệ
   * artboard: nền phủ kín màn, tấm thiệp đứng giữa theo chiều dọc — không kéo
   * giãn, nên hoa và chữ không méo. Chỉ dùng cùng `artboard`.
   */
  fillViewport?: boolean;
  /** Section đầu trang: tải ảnh nền và hoạ tiết ngay, không chờ cuộn tới. */
  priority?: boolean;
  labelledBy?: string;
  /** Chỉ cho layout (grid, min-height…), tuyệt đối không dùng để đặt màu hay size chữ. */
  className?: string;
  /**
   * Chữ gắn lên một hoạ tiết trong `design`, tra theo `name` của hoạ tiết. Đặt
   * theo % của chính hoạ tiết đó, và bay / nhấp nhô cùng nó.
   */
  decorContent?: Partial<Record<ElementName, ReactNode>>;
  children: ReactNode;
};

/**
 * Vỏ chung của mọi section. Nó giữ bốn thứ để section con không phải nhắc lại:
 * nhịp dọc, lề ngang, bảng màu theo tông, và lớp nền của khách.
 *
 * Mặt nhìn của section KHÔNG nằm trong file section — nó nằm ở `design` trong
 * content/client.ts. Nhờ vậy đổi một section từ nền kem sang nền xanh có vân
 * giấy và hai nhành hoa ở góc là sửa nội dung, không phải sửa code.
 *
 * Thứ tự xếp lớp, từ dưới lên: ảnh nền → lớp phủ → vân giấy → hoạ tiết →
 * nội dung. Dải ngăn nằm trên cùng vì nó cưỡi lên đường nối hai section.
 */
const artboardColumn = artboardSpec.column;

export function SectionWrapper({
  section,
  flush = false,
  width = "site",
  artboard = false,
  fillViewport = false,
  priority = false,
  labelledBy,
  className = "",
  decorContent,
  children,
}: SectionWrapperProps) {
  const spec = design[section];
  const background = resolveBackground(spec.background);
  const texture = resolveTexture(spec.texture);
  const divider = resolveDivider(spec.divider);
  const edge = spec.edge ? resolveMask(spec.edge.mask) : null;

  const container = artboard
    ? ""
    : width === "prose"
      ? "container-prose"
      : width === "bleed"
        ? ""
        : "container-site";

  /*
    Mép giấy xé: lớp nền tràn lên/xuống quá mép section theo `edge.top` /
    `edge.bottom` (âm = tràn ra ngoài) và được cắt theo mặt nạ SVG. Section
    sau vẽ đè section trước, nên mép xé phủ lên nền của section phía trên.
    Khi có mép xé, nền màu phẳng của section cũng đi theo lớp này.
  */
  const edgeStyle = edge
    ? {
        top: `${spec.edge!.top}%`,
        bottom: `${spec.edge!.bottom ?? 0}%`,
        maskImage: `url("${edge.inline ?? edge.src}")`,
        WebkitMaskImage: `url("${edge.inline ?? edge.src}")`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
      }
    : undefined;

  const decor = spec.decor?.map((item, i) => (
    <Decor key={`${item.name}-${i}`} {...item} priority={priority}>
      {decorContent?.[item.name]}
    </Decor>
  ));

  return (
    <section
      id={spec.anchor}
      data-tone={spec.tone}
      aria-labelledby={labelledBy}
      className={[
        "relative isolate text-tone-fg",
        edge ? "" : "bg-tone-bg",
        artboard
          ? fillViewport
            ? "flex min-h-svh flex-col justify-center"
            : ""
          : flush
            ? ""
            : "py-section",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {background || edge ? (
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 z-0 ${edge ? "bg-tone-bg" : "inset-y-0"}`}
          style={edgeStyle}
        >
          {background ? (
            <Image
              src={background.src}
              alt=""
              fill
              priority={priority}
              loading={priority ? undefined : edge ? "eager" : undefined}
              fetchPriority={priority ? "high" : undefined}
              sizes={artboard ? `(max-width: ${artboardColumn}) 100vw, ${artboardColumn}` : "100vw"}
              className="object-cover"
            />
          ) : null}
          {/* Lớp phủ bằng chính màu nền của tông, để chữ đọc được dù ảnh sáng hay tối */}
          {background && (spec.overlay ?? 0.7) > 0 ? (
            <div className="absolute inset-0 bg-tone-bg" style={{ opacity: spec.overlay ?? 0.7 }} />
          ) : null}
        </div>
      ) : null}

      {texture ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 bg-repeat"
          style={{
            backgroundImage: `url(${texture.src})`,
            // Ô lặp cố định theo px: vân giấy phải giữ nguyên kích thước hạt
            // ở mọi bề rộng màn hình, nếu co giãn theo màn thì hết ra giấy.
            backgroundSize: "340px",
          }}
        />
      ) : null}

      {artboard ? null : decor}

      {divider ? (
        <div
          aria-hidden
          /* Cưỡi lên đường nối: nửa trên nằm đè sang section phía trước */
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[clamp(1.5rem,6vw,3rem)] -translate-y-1/2 bg-tone-fg"
          style={{
            maskImage: `url(${divider.src})`,
            WebkitMaskImage: `url(${divider.src})`,
            maskRepeat: "repeat-x",
            WebkitMaskRepeat: "repeat-x",
            maskSize: "auto 100%",
            WebkitMaskSize: "auto 100%",
            maskPosition: "center top",
            WebkitMaskPosition: "center top",
          }}
        />
      ) : null}

      {artboard ? (
        /* Tấm thiệp: hoạ tiết (z-[1]) và nội dung (z-[2]) đặt theo % của khung này. */
        <div className="artboard relative w-full">
          {decor}
          <div className="relative z-[2] h-full w-full">{children}</div>
        </div>
      ) : container ? (
        <div className={`relative z-[2] ${container}`}>{children}</div>
      ) : (
        <div className="relative z-[2]">{children}</div>
      )}
    </section>
  );
}
