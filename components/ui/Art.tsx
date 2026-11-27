import type { AllHTMLAttributes, CSSProperties, ElementType, ReactNode } from "react";

import { artBaseline, artboard, artType, type ArtSize } from "@/content/theme";

/*
  Đặt nội dung lên một section `artboard` (SectionWrapper artboard) bằng đúng
  toạ độ của file thiết kế 1080×1920. Mọi con số đổi ra % của tấm thiệp, chữ
  co theo cqw — nên trên điện thoại nào bố cục cũng y như bản PDF.

  Đây là chỗ DUY NHẤT được tính vị trí bằng style inline: đó là hình học của
  artboard, không phải khoảng cách tuỳ tiện. Màu và cỡ chữ vẫn lấy từ token.
*/

const pctX = (x: number) => `${(x / artboard.width) * 100}%`;
const pctY = (y: number) => `${(y / artboard.height) * 100}%`;

const SIZE_CLASS: Record<ArtSize, string> = {
  xl: "text-art-xl",
  lg: "text-art-lg",
  md: "text-art-md",
  sm: "text-art-sm",
  xs: "text-art-xs",
};

type ArtTextProps = Omit<AllHTMLAttributes<HTMLElement>, "style" | "size" | "as"> & {
  /** Toạ độ x của điểm neo (giữa dòng khi align="center"). */
  x: number;
  /** Toạ độ y của đường chân chữ (baseline) trong file thiết kế. */
  y: number;
  size: ArtSize;
  font?: "display" | "body";
  align?: "center" | "left";
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

/** Một dòng chữ đặt theo baseline, đúng như trong file thiết kế. */
export function ArtText({
  x,
  y,
  size,
  font = "body",
  align = "center",
  as: Tag = "p",
  className = "",
  children,
  ...rest
}: ArtTextProps) {
  const top = y - artBaseline[font] * artType[size];
  /* Căn giữa bằng một khung rộng bằng tấm thiệp đặt tâm tại x, không dùng
     transform — GSAP (data-reveal) cần transform cho chuyển động của nó. */
  const style: CSSProperties =
    align === "center"
      ? { left: pctX(x - artboard.width / 2), width: pctX(artboard.width), top: pctY(top) }
      : { left: pctX(x), top: pctY(top) };
  return (
    <Tag
      className={[
        "absolute whitespace-nowrap",
        align === "center" ? "text-center" : "",
        font === "display" ? "font-display" : "font-body",
        SIZE_CLASS[size],
        className,
      ].join(" ")}
      style={style}
      {...rest}
    >
      {children}
    </Tag>
  );
}

type ArtBoxProps = Omit<AllHTMLAttributes<HTMLElement>, "style" | "size" | "as"> & {
  /** [x0, y0, x1, y1] trong toạ độ artboard. */
  box: readonly [number, number, number, number];
  as?: ElementType;
  className?: string;
  children?: ReactNode;
};

/** Một khối chữ nhật đặt theo toạ độ artboard — cho ô nhập, nét gạch, chấm. */
export function ArtBox({ box, as: Tag = "div", className = "", children, ...rest }: ArtBoxProps) {
  const [x0, y0, x1, y1] = box;
  return (
    <Tag
      className={`absolute ${className}`}
      style={{ left: pctX(x0), top: pctY(y0), width: pctX(x1 - x0), height: pctY(y1 - y0) }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
