import { ArtText } from "@/components/ui/Art";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { thankYou } from "@/content/client";

/**
 * Lời cảm ơn (layout6): tấm biển kem giữa nhành hoa và chim én. Biển, hoa,
 * chim là hoạ tiết trong `design.thankYou`.
 */
export function ThankYou() {
  return (
    <SectionWrapper section="thankYou" artboard labelledBy="thanks-title">
      <div data-reveal className="absolute inset-0 text-wine">
        <ArtText x={537} y={934} size="sm">
          {thankYou.eyebrow}
        </ArtText>
        <ArtText as="h2" id="thanks-title" x={542} y={1023} size="lg" font="display">
          {thankYou.title}
        </ArtText>
        {thankYou.lines.map((line, i) => (
          <ArtText key={line} x={539 - i * 2} y={1074 + i * 18} size="xs">
            {line}
          </ArtText>
        ))}
      </div>
    </SectionWrapper>
  );
}
