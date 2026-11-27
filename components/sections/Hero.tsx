import { ArtBox, ArtText } from "@/components/ui/Art";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { couple, hero } from "@/content/client";

/**
 * Trang bìa (layout1): khung gương bầu dục, tên viết tay, ngày cưới.
 *
 * Tên hai người là hình vector `names-script` (lấy thẳng từ PDF) nằm trong
 * `design.hero.decor`; ở đây chỉ còn một thẻ h1 ẩn để trình đọc màn hình và
 * công cụ tìm kiếm đọc được tên. Các dòng gắn `data-hero` hiện ngay khi trang
 * mở, không chờ cuộn.
 */
export function Hero() {
  return (
    <SectionWrapper section="hero" artboard fillViewport priority labelledBy="hero-title">
      <h1 id="hero-title" className="sr-only">
        {hero.title} {couple.groom} &amp; {couple.bride}, {hero.date}
      </h1>

      <div data-reveal data-hero aria-hidden className="absolute inset-0">
        <ArtBox box={[356, 585, 400, 587]} className="bg-ink" />
        <ArtText x={540} y={597} size="md" font="display" className="text-crimson">
          {hero.title}
        </ArtText>
        <ArtBox box={[680, 585, 724, 587]} className="bg-ink" />

        <ArtText x={534} y={1115} size="md" font="display" className="text-crimson">
          {hero.date}
        </ArtText>
      </div>

      <ArtText
        data-reveal
        data-hero
        x={539}
        y={1715}
        size="sm"
        className="font-medium italic text-tone-muted"
      >
        {hero.scrollHint}
      </ArtText>
    </SectionWrapper>
  );
}
