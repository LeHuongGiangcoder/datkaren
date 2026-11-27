/**
 * TỰ SINH — đừng sửa tay. Chạy `npm run assets` để dựng lại.
 *
 * Bản kê những gì đang có trong brand/. Nguồn thật nằm ở brand/, bản chép để
 * phục vụ nằm ở public/brand/. Gắn asset vào section ở `design` trong
 * content/client.ts; TypeScript sẽ bắt lỗi nếu gõ sai tên.
 */

export const assets = {
  /** Vân giấy / hoạ tiết lặp, trải kín nền section */
  textures: {},

  /** Ảnh nền full-bleed của một section */
  backgrounds: {
    "door": { src: "/brand/backgrounds/door.webp", width: 941, height: 1672 },
    "paper-cream": { src: "/brand/backgrounds/paper-cream.webp" },
    "paper-red": { src: "/brand/backgrounds/paper-red.webp" },
  },

  /** Hoạ tiết rời (hoa, ruy băng, con dấu) — nền trong suốt */
  elements: {
    "bird-branch": { src: "/brand/elements/bird-branch.webp", width: 1419, height: 1109 },
    "bird-card": { src: "/brand/elements/bird-card.webp", width: 1414, height: 943 },
    "card-rsvp": { src: "/brand/elements/card-rsvp.webp", width: 678, height: 1600 },
    "carnation": { src: "/brand/elements/carnation.webp", width: 785, height: 781 },
    "chandelier": { src: "/brand/elements/chandelier.webp", width: 603, height: 536 },
    "frame-gold": { src: "/brand/elements/frame-gold.webp", width: 941, height: 1672 },
    "frame-oval": { src: "/brand/elements/frame-oval.webp", width: 1024, height: 1536 },
    "hanging-greens": { src: "/brand/elements/hanging-greens.webp", width: 719, height: 1078 },
    "house-sketch": { src: "/brand/elements/house-sketch.webp", width: 691, height: 461 },
    "lily-red": { src: "/brand/elements/lily-red.webp", width: 242, height: 256 },
    "lily-white": { src: "/brand/elements/lily-white.webp", width: 416, height: 368 },
    "names-script": { src: "/brand/elements/names-script.svg", width: 611, height: 330 },
    "orchid-sketch": { src: "/brand/elements/orchid-sketch.webp", width: 557, height: 884 },
    "orchid-spray": { src: "/brand/elements/orchid-spray.webp", width: 479, height: 851 },
    "orchid-white": { src: "/brand/elements/orchid-white.webp", width: 469, height: 833 },
    "peony": { src: "/brand/elements/peony.webp", width: 443, height: 425 },
    "plaque-crimson": { src: "/brand/elements/plaque-crimson.webp", width: 1600, height: 1211 },
    "plaque-thanks": { src: "/brand/elements/plaque-thanks.webp", width: 1600, height: 1211 },
    "swallow": { src: "/brand/elements/swallow.webp", width: 476, height: 714 },
  },

  /** Dải ngăn giữa hai section, lặp theo chiều ngang */
  dividers: {},

  /** Mặt nạ cắt mép nền section (giấy xé) — SVG, phần đen là phần giữ lại */
  masks: {
    "torn-a": { src: "/brand/masks/torn-a.svg", width: 1080, height: 2051 },
    "torn-b": { src: "/brand/masks/torn-b.svg", width: 1080, height: 1963 },
    "torn-c": { src: "/brand/masks/torn-c.svg", width: 1080, height: 2049 },
    "torn-d": { src: "/brand/masks/torn-d.svg", width: 1080, height: 2069 },
  },

  /** Atlas chuyển động: nhiều khung hình xếp lưới trên một ảnh (chim đập cánh, hoa nở) */
  sprites: {
    "lily-red-bloom": { src: "/brand/sprites/lily-red-bloom.webp", width: 2816, height: 2816 },
    "lily-red-half": { src: "/brand/sprites/lily-red-half.webp", width: 256, height: 256 },
    "lily-white-bloom": { src: "/brand/sprites/lily-white-bloom.webp", width: 2816, height: 2816 },
    "lily-white-half": { src: "/brand/sprites/lily-white-half.webp", width: 256, height: 256 },
    "swallow-flight": { src: "/brand/sprites/swallow-flight.webp", width: 1536, height: 1024 },
  },
} as const;

export type TextureName = keyof typeof assets.textures;
export type BackgroundName = keyof typeof assets.backgrounds;
export type ElementName = keyof typeof assets.elements;
export type DividerName = keyof typeof assets.dividers;
export type MaskName = keyof typeof assets.masks;
export type SpriteName = keyof typeof assets.sprites;
