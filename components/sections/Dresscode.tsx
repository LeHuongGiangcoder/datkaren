import { ArtBox, ArtText } from "@/components/ui/Art";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { dresscode } from "@/content/client";

/** Bốn chấm màu trên tấm thẻ chim ngậm (toạ độ artboard). */
const DOTS: [number, number, number, number][] = [
  [381, 1148, 448, 1215],
  [472, 1141, 539, 1208],
  [563, 1133, 630, 1201],
  [654, 1126, 722, 1194],
];

/**
 * Trang phục (layout4): đèn chùm, chim ngậm tấm thẻ bảng màu. Màu chấm lấy
 * từ `dresscode.swatches`; đèn chùm và chim là hoạ tiết trong `design`.
 */
export function Dresscode() {
  return (
    <SectionWrapper section="dresscode" artboard labelledBy="dresscode-title">
      <div data-reveal className="absolute inset-0">
        <ArtText x={540} y={463} size="sm" className="font-medium text-ink">
          {dresscode.eyebrow}
        </ArtText>
        <ArtBox box={[379, 486, 701, 489]} className="bg-crimson" />
        <ArtText as="h2" id="dresscode-title" x={540} y={570} size="lg" font="display" className="text-ink">
          {dresscode.title}
        </ArtText>
      </div>

      <ul data-reveal aria-label="Bảng màu gợi ý" className="contents">
        {dresscode.swatches.slice(0, DOTS.length).map((swatch, i) => (
          <ArtBox
            as="li"
            key={swatch.hex}
            box={DOTS[i]}
            title={swatch.name}
            aria-label={swatch.name}
            className="rounded-full"
          >
            {/* Màu chấm là dữ liệu của khách (client.ts), không phải token giao diện */}
            <span className="block size-full rounded-full" style={{ backgroundColor: swatch.hex }} />
          </ArtBox>
        ))}
      </ul>

      <div data-reveal className="absolute inset-0">
        {dresscode.note.map((line, i) => (
          <ArtText key={line} x={540} y={1434 + i * 36} size="sm" className="italic text-ink">
            {line}
          </ArtText>
        ))}
      </div>
    </SectionWrapper>
  );
}
