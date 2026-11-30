/**
 * Dựng brand/sprites/bird-branch-head.webp từ bird-head-turn-asset-kit.
 *
 *   node scripts/build-bird-head.mjs
 *
 * Atlas gốc của kit có 144 khung lossless (4.6MB, 46MB khi giải nén) nhưng phần
 * lớn là khung trùng: đứng yên, giữ ánh nhìn, và lượt quay về lặp lại các góc
 * của lượt quay đi. Ở đây chỉ giữ 36 khung khác nhau — 28 góc quay đầu + 8 độ
 * mở mỏ — còn thứ tự phát nằm trong components/ui/BirdBranchArt.tsx.
 *
 * Kit nằm ở brand/design-source (không commit); chỉ cần chạy lại khi đổi kit.
 */
import sharp from "sharp";

const KIT = "brand/design-source/bird-head-turn-asset-kit";
const OUT = "brand/sprites/bird-branch-head.webp";
const W = 320;
const H = 250;
const KIT_COLUMNS = 12;
const COLUMNS = 7;
/** Từ cột này sang phải là nụ hoa, không phải chim: giữ nguyên như ảnh gốc. */
const FREEZE_FROM = 290;

// 20–47: quay 0→45° · 56–63: mở mỏ 0→100% (khung 47 là mỏ khép ở 45°)
const FRAMES = [
  ...Array.from({ length: 28 }, (_, i) => 20 + i),
  ...Array.from({ length: 8 }, (_, i) => 56 + i),
];

const { data: atlas, info } = await sharp(`${KIT}/head-atlas.webp`)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

const rows = Math.ceil(FRAMES.length / COLUMNS);
const out = Buffer.alloc(COLUMNS * W * rows * H * 4);
const at = (frame, x, y) =>
  (((Math.floor(frame / KIT_COLUMNS) * H + y) * info.width) + (frame % KIT_COLUMNS) * W + x) * 4;

FRAMES.forEach((frame, i) => {
  const ox = (i % COLUMNS) * W;
  const oy = Math.floor(i / COLUMNS) * H;
  for (let y = 0; y < H; y++) {
    const to = ((oy + y) * COLUMNS * W + ox) * 4;
    atlas.copy(out, to, at(frame, 0, y), at(frame, FREEZE_FROM, y));
    atlas.copy(out, to + FREEZE_FROM * 4, at(0, FREEZE_FROM, y), at(0, FREEZE_FROM, y) + (W - FREEZE_FROM) * 4);
  }
});

const done = await sharp(out, { raw: { width: COLUMNS * W, height: rows * H, channels: 4 } })
  .webp({ quality: 88, alphaQuality: 100, effort: 6 })
  .toFile(OUT);
console.log(OUT, `${FRAMES.length} khung`, `${done.width}x${done.height}`, `${Math.round(done.size / 1024)}KB`);
