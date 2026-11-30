/**
 * Dựng brand/sprites/bird-card-rig.webp từ kit brand/design-source/bird-flight-kit:
 * bốn lớp xếp dọc trên một ảnh, đúng thứ tự vẽ — cánh xa, thân + biển, cánh
 * gần, vùng giấu cánh. Chỉ chạy lại khi kit đổi: `node scripts/build-bird-rig.mjs`.
 *
 * Kit cắt cánh gần bằng một đường thẳng sắc, nên cánh hạ xuống là lộ góc cắt
 * nhô lên và hở với cổ. Ở đây vá lại khớp vai (toạ độ theo khung 1000×667):
 *   - thân: xoá cái gai sót lại, phủ lông lên mảng trắng ở gáy
 *   - cánh gần: làm mềm mép gốc cánh để hoà vào lông thân
 *   - vùng giấu cánh: mặt nạ đứng yên theo thân, gốc cánh lẩn dưới lông sườn
 */
import sharp from "sharp";

const SRC = "brand/design-source/bird-flight-kit/layers";
const OUT = "brand/sprites/bird-card-rig.webp";
const W = 1000;
const H = 667;

const svg = (body) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>` +
      [1, 2, 3, 4]
        .map((n) => `<filter id="b${n}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${n === 1 ? 0.6 : n}"/></filter>`)
        .join("") +
      `</defs>${body}</svg>`,
  );
const png = (img) => img.png().toBuffer();
const load = (name) => png(sharp(`${SRC}/${name}.png`).ensureAlpha().resize(W, H, { fit: "fill" }));
const erase = (img, body) => png(sharp(img).composite([{ input: svg(body), blend: "dest-out" }]));
const keep = (img, body) => png(sharp(img).composite([{ input: svg(body), blend: "dest-in" }]));
/** Dời cả lớp đi (dx, dy), phần trống là trong suốt. */
const shift = (img, dx, dy) =>
  png(
    sharp({ create: { width: W, height: H, channels: 4, background: "#0000" } }).composite([
      { input: Buffer.from(img), left: 0, top: 0 },
    ]),
  ).then(async (full) => {
    const cut = await png(sharp(full).extract({ left: 420, top: 180, width: 260, height: 260 }));
    return png(
      sharp({ create: { width: W, height: H, channels: 4, background: "#0000" } }).composite([
        { input: cut, left: 420 + dx, top: 180 + dy },
      ]),
    );
  });

const far = await erase(await load("wing-far"), `<rect x="652" y="187" width="12" height="12"/>`);

const bodyRaw = await load("body-card");
/* Lông ngực dời lên gáy, chỉ giữ một mảng mép mềm che chỗ trắng */
const patch = await keep(
  await shift(bodyRaw, -32, -24),
  `<path d="M474 262 Q482 236 500 234 L514 244 L512 262 L492 268 Z" filter="url(#b3)"/>`,
);
const bodyPatched = await png(sharp(bodyRaw).composite([{ input: patch }]));
/* Đường viền gáy → lưng liền một nét cong lõm */
const body = await erase(
  bodyPatched,
  `<path d="M440 205 L497 205 L494 224 Q491 243 468 257 L440 272 Z" filter="url(#b2)"/>`,
);

const near = await erase(
  await load("wing-near"),
  `<path d="M498 262 L478 270 L460 276 Q438 304 418 338 L384 366 L350 372" fill="none" stroke="#000" stroke-width="9" filter="url(#b4)"/>`,
);

/*
  Vùng giấu cánh: phần cánh gần lọt vào đây được coi như nằm dưới lông thân.
  Mép là đường sườn từ vai xuống bụng, tua tủa theo chiều lông (xuôi về đuôi)
  để cánh trông mọc ra từ lớp lông thay vì dán lên ngực.
*/
const FLANK = [
  [487, 236], [486, 256], [474, 280], [456, 304], [438, 330], [422, 356], [409, 380], [402, 396],
];
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tufts = [];
for (let i = 1; i < FLANK.length - 1; i++) {
  for (let k = 0; k < 9; k++) {
    const t = k / 9;
    const x = FLANK[i][0] + (FLANK[i + 1][0] - FLANK[i][0]) * t;
    const y = FLANK[i][1] + (FLANK[i + 1][1] - FLANK[i][1]) * t;
    const len = (8 + rand() * 20) * Math.min(1, (y - 250) / 40);
    const a = ((128 + rand() * 26) * Math.PI) / 180; // xuôi lông: xuống dưới, về phía đuôi
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    const w = 2 + rand() * 2;
    tufts.push(
      `M${x - dy * w + 6} ${y + dx * w} L${x + dx * len} ${y + dy * len} L${x + dy * w + 6} ${y - dx * w} Z`,
    );
  }
}
const hide = await png(
  sharp(
    svg(
      `<path d="M${FLANK.map((p) => p.join(" ")).join(" L")} L640 396 L640 236 Z" filter="url(#b3)"/>` +
        /* dưới bụng không còn lông để lẩn vào: cắt gọn theo chiều lông cánh */
        `<path d="M402 390 L398 450 L640 450 L640 390 Z" filter="url(#b1)"/>` +
        `<path d="${tufts.join(" ")}" filter="url(#b1)"/>`,
    ),
  ),
);

await sharp({ create: { width: W, height: H * 4, channels: 4, background: "#0000" } })
  .composite([far, body, near, hide].map((input, i) => ({ input, left: 0, top: H * i })))
  .webp({ quality: 82, alphaQuality: 90, effort: 6 })
  .toFile(OUT);
