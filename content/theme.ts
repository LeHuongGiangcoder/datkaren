/**
 * HỆ THỐNG THIẾT KẾ — nguồn duy nhất cho màu, chữ và khoảng cách.
 *
 * Mọi giá trị ở đây được layout.tsx in ra thành CSS variable trên :root, và
 * app/globals.css map chúng vào utility của Tailwind (`bg-cream`, `py-section`,
 * `text-h2`…). Nghĩa là:
 *
 *   • Đổi màu / font / nhịp khoảng cách của cả site → sửa DUY NHẤT file này.
 *   • Component KHÔNG được viết số padding/margin cứng. Luôn dùng utility đã
 *     map sẵn: px-gutter, py-section, gap-block, gap-stack, gap-tight.
 *
 * Khoảng cách viết theo mobile-first: số đầu trong clamp() là giá trị trên
 * điện thoại, số cuối là trên desktop, ở giữa là nhịp giãn theo chiều rộng.
 * Breakpoint dùng chung (khớp mặc định Tailwind):
 *   sm 40rem/640px · md 48rem/768px · lg 64rem/1024px · xl 80rem/1280px
 * Thêm biến thể `short:` cho máy nằm ngang (max-height 32rem).
 */

/* ---------------------------------------------------------------- PALETTE */

export const palette = {
  /** Giấy kem — nền các section sáng (lấy từ paper-cream) */
  cream: "#e9e0d0",
  creamDeep: "#ddd2bf",
  /** Đỏ rượu — nền các section tối (lấy từ paper-red) */
  wine: "#76081b",
  wineDeep: "#5a0513",
  /** Đỏ son — chữ nhấn, nét gạch, nút, chấm radio */
  crimson: "#8a0020",
  /** Chữ trên nền kem */
  ink: "#720517",
  inkSoft: "#8a0020",
  /** Chữ trên nền đỏ */
  ivory: "#fff5dc",
  sand: "#deceb9",
  /** Nhũ vàng của khung trình tự / thẻ RSVP */
  gold: "#c9a24a",
  goldSoft: "#e8d29a",
  /** Màn mở cửa: ánh sáng ấm tràn qua khe cửa, và bóng tối trên cánh cửa khi xoay */
  champagne: "#f9e9c8",
  warmWhite: "#fffaf0",
  doorShadow: "#180005",
  /** Nền thẻ RSVP, ô nhập */
  surface: "#f5ebdc",
  line: "#8a0020",
} as const;

/**
 * Bảng màu theo "tông" của section. SectionWrapper nhận `tone` và đặt
 * --section-bg / --section-fg / --section-accent, nên nút, gạch, input bên
 * trong tự đổi màu theo section mà không cần truyền prop.
 */
export const tones = {
  light: {
    bg: palette.cream,
    fg: palette.ink,
    muted: palette.inkSoft,
    accent: palette.crimson,
    line: palette.line,
    contrast: palette.wine,
  },
  paper: {
    bg: palette.surface,
    fg: palette.ink,
    muted: palette.inkSoft,
    accent: palette.crimson,
    line: palette.line,
    contrast: palette.wine,
  },
  dark: {
    bg: palette.wine,
    fg: palette.ivory,
    muted: palette.sand,
    accent: palette.ivory,
    line: "rgba(255, 245, 220, 0.85)",
    contrast: palette.ivory,
  },
} as const;

export type Tone = keyof typeof tones;

/* ------------------------------------------------------------- TYPOGRAPHY */

/**
 * Ba họ chữ. Giá trị là CSS variable do next/font sinh ra trong layout.tsx
 * (--ff-display / --ff-body / --ff-script) — đổi font thì sửa cả hai nơi.
 *
 * Lưu ý tiếng Việt: chỉ chọn font có subset "vietnamese" trên Google Fonts.
 * Font script mua ngoài thường thiếu dấu (ơ, ư, đ, dấu chồng) nên không dùng
 * làm font mặc định cho chữ có dấu.
 */
export const fonts = {
  display: 'var(--ff-display), Georgia, "Times New Roman", serif',
  body: "var(--ff-body), ui-sans-serif, system-ui, sans-serif",
  script: 'var(--ff-display), Georgia, serif',
} as const;

/* -------------------------------------------------------------- ARTBOARD */

/**
 * Thiệp này dựng theo artboard: mỗi section là một tấm thiệp dọc 1080×1920
 * đúng như file thiết kế, mọi thứ trong đó đặt theo toạ độ của artboard và co
 * theo bề rộng tấm thiệp (đơn vị `cqw`). Nhờ vậy điện thoại nào cũng thấy y
 * hệt bản PDF, chỉ to nhỏ khác nhau.
 *
 * `column` là bề rộng tối đa của cột thiệp trên máy tính / iPad.
 */
export const artboard = {
  width: 1080,
  height: 1920,
  column: "30rem",
} as const;

/**
 * Thang chữ trên artboard, tính bằng px của file thiết kế (khổ 1080).
 * layout.tsx đổi ra cqw: 60 → calc(60cqw / 10.8).
 */
export const artType = {
  xl: 72,
  lg: 60,
  md: 40,
  sm: 30,
  xs: 15,
} as const;

export type ArtSize = keyof typeof artType;

/**
 * Vị trí đường chân chữ trong một dòng `line-height: 1`, tính theo em — dùng
 * để đặt chữ theo baseline như trong file thiết kế. Lấy từ hhea của font.
 */
export const artBaseline = {
  display: 0.7325,
  body: 0.8585,
} as const;

/** Thang chữ. Không được dùng size nào ngoài danh sách này. */
export const typeScale = {
  display: { size: "clamp(3rem, 12vw, 7rem)", line: "0.92", tracking: "-0.015em" },
  h1: { size: "clamp(2.5rem, 8vw, 4.75rem)", line: "0.98", tracking: "-0.01em" },
  h2: { size: "clamp(1.875rem, 5.2vw, 3rem)", line: "1.08", tracking: "-0.005em" },
  h3: { size: "clamp(1.375rem, 3.2vw, 2rem)", line: "1.18", tracking: "0em" },
  h4: { size: "clamp(1.125rem, 2.2vw, 1.375rem)", line: "1.3", tracking: "0em" },
  lead: { size: "clamp(1.0625rem, 1.5vw, 1.1875rem)", line: "1.65", tracking: "0em" },
  body: { size: "1rem", line: "1.7", tracking: "0em" },
  small: { size: "0.875rem", line: "1.6", tracking: "0em" },
  /** Dòng chữ nhỏ in hoa trên tiêu đề section */
  eyebrow: { size: "0.75rem", line: "1.2", tracking: "0.26em" },
} as const;

export const weights = {
  body: "400",
  bodyMedium: "500",
  bodyBold: "600",
  display: "400",
} as const;

/* ---------------------------------------------------------------- SPACING */

/**
 * Nhịp dọc của trang. Chỉ có năm bậc — mọi khoảng cách trong site phải rơi
 * vào một trong năm bậc này.
 *
 *   gutter  lề ngang của container (đã cộng safe-area cho máy có tai thỏ)
 *   section khoảng cách trên/dưới của một section
 *   block   khoảng cách giữa hai khối lớn trong cùng section
 *   stack   khoảng cách giữa các phần tử trong một khối
 *   tight   khoảng cách giữa các dòng chữ đi liền nhau
 */
export const spacing = {
  gutter: "clamp(1.25rem, 5vw, 3rem)",
  section: "clamp(3.5rem, 9vw, 8rem)",
  block: "clamp(2rem, 5vw, 4rem)",
  stack: "1.25rem",
  tight: "0.625rem",
} as const;

export const sizes = {
  /** Vùng chạm tối thiểu — WCAG 2.5.8 / iOS HIG */
  tap: "2.75rem",
  /** Nút dùng chung một bề rộng để không so le khi đứng cạnh nhau */
  btn: "14rem",
  containerSite: "72rem",
  containerProse: "40rem",
} as const;

export const radius = {
  paper: "2px",
  card: "8px",
  btn: "999px",
} as const;

export const shadow = {
  paper: "0 10px 28px -14px rgb(51 48 42 / 0.3)",
  lift: "0 22px 50px -22px rgb(51 48 42 / 0.45)",
} as const;

/* ----------------------------------------------------------------- MOTION */

export const motion = {
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
  durationFast: "200ms",
  durationBase: "420ms",
  durationSlow: "900ms",
  durationDissolve: "1500ms",
  /** GSAP đọc ba số này trong components/ui/Motion.tsx */
  revealBlur: 8,
  revealDuration: 1.4,
  revealStagger: 0.12,
} as const;

/* -------------------------------------------------- CSS VARIABLE EXPORTER */

/**
 * Dựng khối `:root { … }` từ các token ở trên. layout.tsx chèn chuỗi này vào
 * một thẻ <style>, nên không cần build step và không cần sửa CSS khi đổi theme.
 */
export function themeCssVars(): string {
  const lines: string[] = [];
  const push = (name: string, value: string) => lines.push(`  --t-${name}: ${value};`);

  for (const [key, value] of Object.entries(palette)) {
    push(`color-${kebab(key)}`, value);
  }

  push("font-display", fonts.display);
  push("font-body", fonts.body);
  push("font-script", fonts.script);

  for (const [key, step] of Object.entries(typeScale)) {
    push(`text-${kebab(key)}`, step.size);
    push(`leading-${kebab(key)}`, step.line);
    push(`tracking-${kebab(key)}`, step.tracking);
  }

  for (const [key, value] of Object.entries(weights)) {
    push(`weight-${kebab(key)}`, value);
  }

  for (const [key, value] of Object.entries(spacing)) {
    push(`space-${kebab(key)}`, value);
  }

  push("artboard-ratio", `${artboard.width} / ${artboard.height}`);
  push("artboard-column", artboard.column);
  for (const [key, value] of Object.entries(artType)) {
    push(`art-${key}`, `calc(${value}cqw / ${artboard.width / 100})`);
  }

  for (const [key, value] of Object.entries(sizes)) {
    push(`size-${kebab(key)}`, value);
  }

  for (const [key, value] of Object.entries(radius)) {
    push(`radius-${kebab(key)}`, value);
  }

  for (const [key, value] of Object.entries(shadow)) {
    push(`shadow-${kebab(key)}`, value);
  }

  push("ease", motion.ease);
  push("duration-fast", motion.durationFast);
  push("duration-base", motion.durationBase);
  push("duration-slow", motion.durationSlow);
  push("duration-dissolve", motion.durationDissolve);

  /* Tông mặc định của trang, trước khi section nào đặt tông của nó. */
  const base = tones.light;
  push("section-bg", base.bg);
  push("section-fg", base.fg);
  push("section-muted", base.muted);
  push("section-accent", base.accent);
  push("section-line", base.line);
  push("section-contrast", base.contrast);

  const toneBlocks = Object.entries(tones)
    .map(([name, tone]) =>
      [
        `[data-tone="${name}"] {`,
        `  --t-section-bg: ${tone.bg};`,
        `  --t-section-fg: ${tone.fg};`,
        `  --t-section-muted: ${tone.muted};`,
        `  --t-section-accent: ${tone.accent};`,
        `  --t-section-line: ${tone.line};`,
        `  --t-section-contrast: ${tone.contrast};`,
        `}`,
      ].join("\n"),
    )
    .join("\n");

  return `:root {\n${lines.join("\n")}\n}\n${toneBlocks}`;
}

function kebab(value: string): string {
  return value.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}
