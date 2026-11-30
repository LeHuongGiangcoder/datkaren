/**
 * Dựng brand/sprites/bird-card-flight.webp từ kit
 * brand/design-source/bird-wingbeat-v2: chim cầm biển đập cánh, 29 khung xếp
 * lưới 6 cột. Chỉ chạy lại khi kit đổi: `node scripts/build-bird-flight.mjs`.
 *
 * Kit có 12 pose vẽ tay và 36 frame nội suy; nhiều frame nội suy bị nát lông nên
 * ở đây chỉ lấy pose vẽ tay cộng các frame nội suy sạch. Ô nào phát lúc nào nằm
 * ở `BIRD_CARD.sequence` trong components/ui/MotionArt.tsx.
 */
import sharp from "sharp";

const KIT = "brand/design-source/bird-wingbeat-v2";
const OUT = "brand/sprites/bird-card-flight.webp";
const SIZE = 362;
const CROP = { left: 9, top: 12, width: 346, height: 328 };
/** Nguồn chỉ 362px: phóng sẵn 1.5× bằng Lanczos, đỡ nhoè hơn để trình duyệt tự phóng. */
const CELL = { w: 519, h: 492 };
const COLS = 6;

const f = (n) => `frames/frame_${String(n).padStart(2, "0")}.png`;
const p = (n) => `poses/pose_${String(n).padStart(2, "0")}.png`;

/*
  Ba khung nâng cánh: kit cho cánh xa nhảy thẳng từ dưới lên trên (frame 26–28
  nát), nên lấy thân + cánh gần của frame đó, cánh xa của pose có độ cao hợp.
*/
const CELLS = [
  f(0), f(1), f(2), p(1), p(2), f(6),
  p(3), f(8), f(9), p(4), p(5), p(6),
  p(7), f(18), f(19), f(20), p(8), f(24),
  p(9), { body: f(26), far: p(2) }, { body: f(27), far: p(1) }, { body: f(28), far: f(29) }, p(10), f(30),
  f(31), f(32), p(11), f(34), f(35),
];

const load = async (file) =>
  (await sharp(`${KIT}/${file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;

/** Giữ lại mảng liền lớn nhất (chim + biển), bỏ các vệt ma rời rạc của nội suy. */
function keepLargest(px) {
  const label = new Int32Array(SIZE * SIZE);
  let best = { id: 0, n: 0 };
  let id = 0;
  for (let start = 0; start < label.length; start++) {
    if (label[start] || px[start * 4 + 3] < 24) continue;
    id++;
    const stack = [start];
    label[start] = id;
    let n = 0;
    while (stack.length) {
      const k = stack.pop();
      n++;
      const x = k % SIZE;
      const y = (k - x) / SIZE;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [a, b] = [x + dx, y + dy];
          if (a < 0 || b < 0 || a >= SIZE || b >= SIZE) continue;
          const m = b * SIZE + a;
          if (label[m] || px[m * 4 + 3] < 24) continue;
          label[m] = id;
          stack.push(m);
        }
      }
    }
    if (n > best.n) best = { id, n };
  }
  for (let k = 0; k < label.length; k++) if (label[k] !== best.id) px.fill(0, k * 4, k * 4 + 4);
  return px;
}

/** Độ lệch (dx, dy) để vùng đầu + ngực của `b` khớp `a` nhất. */
function align(a, b) {
  let best = { dx: 0, dy: 0, err: Infinity };
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -5; dx <= 5; dx++) {
      let err = 0;
      for (let y = 95; y < 190; y++) {
        for (let x = 190; x < 238; x++) {
          const i = (y * SIZE + x) * 4;
          const j = ((y - dy) * SIZE + (x - dx)) * 4;
          err += Math.abs(a[i + 1] - b[j + 1]) + Math.abs(a[i + 3] - b[j + 3]);
        }
      }
      if (err < best.err) best = { dx, dy, err };
    }
  }
  return best;
}

/** Nửa trái của `body`, nửa phải (từ ngực) phía trên biển của `far`, nối mềm. */
function splice(body, far) {
  const { dx, dy } = align(body, far);
  const out = Buffer.from(body);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const seam = Math.max(0, Math.min(1, (x - 224 + Math.max(0, y - 172) * 1.1) / 10));
      const floor = Math.max(0, Math.min(1, (226 - y) / 6));
      const t = seam * floor;
      if (!t) continue;
      const i = (y * SIZE + x) * 4;
      const [sx, sy] = [x - dx, y - dy];
      const j = (sy * SIZE + sx) * 4;
      const inside = sx >= 0 && sy >= 0 && sx < SIZE && sy < SIZE;
      const ab = body[i + 3] * (1 - t);
      const af = (inside ? far[j + 3] : 0) * t;
      const alpha = ab + af;
      for (let c = 0; c < 3; c++) {
        out[i + c] = alpha ? (body[i + c] * ab + (inside ? far[j + c] : 0) * af) / alpha : 0;
      }
      out[i + 3] = alpha;
    }
  }
  return out;
}

/** Nguồn có viền cắt răng cưa (alpha 0/255): làm mềm viền, chỉ ăn vào trong. */
function softenEdge(px) {
  const a = Uint8Array.from({ length: SIZE * SIZE }, (_, k) => px[k * 4 + 3]);
  for (let y = 1; y < SIZE - 1; y++) {
    for (let x = 1; x < SIZE - 1; x++) {
      const k = y * SIZE + x;
      if (!a[k]) continue;
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += a[k + dy * SIZE + dx];
      px[k * 4 + 3] = Math.min(a[k], sum / 9 + 24);
    }
  }
  return px;
}

const tiles = await Promise.all(
  CELLS.map(async (cell, i) => {
    const px =
      typeof cell === "string"
        ? await load(cell)
        : splice(await load(cell.body), await load(cell.far));
    const input = await sharp(softenEdge(keepLargest(px)), { raw: { width: SIZE, height: SIZE, channels: 4 } })
      .extract(CROP)
      .resize(CELL.w, CELL.h, { fit: "fill", kernel: "lanczos3" })
      .sharpen({ sigma: 0.6 })
      .png()
      .toBuffer();
    return { input, left: (i % COLS) * CELL.w, top: Math.floor(i / COLS) * CELL.h };
  }),
);

await sharp({
  create: {
    width: COLS * CELL.w,
    height: Math.ceil(CELLS.length / COLS) * CELL.h,
    channels: 4,
    background: "#0000",
  },
})
  .composite(tiles)
  .webp({ quality: 70, alphaQuality: 80, effort: 6 })
  .toFile(OUT);
