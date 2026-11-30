import { ArtBox, ArtText } from "@/components/ui/Art";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { venue, venueInfo } from "@/content/client";

/**
 * Địa điểm — dùng lại layout trang phục (layout4) trên nền đỏ: chim cầm tấm
 * biển ghi tên địa điểm, bản vẽ ngôi nhà, dưới cùng là địa chỉ và nút bản đồ. Chim và ngôi nhà
 * là hoạ tiết trong `design.venue`; chữ trên biển giữ màu son vì biển trắng.
 */
export function Venue() {
  return (
    <SectionWrapper
      section="venue"
      artboard
      labelledBy="venue-title"
      decorContent={{
        /* Chữ trên biển bay và nhấp nhô cùng chim. Tấm biển hơi nghiêng lên
           bên phải (~4°), chữ nghiêng theo. */
        "bird-card": (
          <span className="absolute left-[51.1%] top-[81.8%] -translate-x-1/2 -translate-y-1/2 -rotate-4 whitespace-nowrap font-display text-art-lg text-crimson">
            {venueInfo.sign}
          </span>
        ),
      }}
    >
      <div data-reveal className="absolute inset-0">
        <ArtText x={540} y={187} size="sm" className="font-medium">
          {venueInfo.eyebrow}
        </ArtText>
        <ArtBox box={[379, 210, 701, 213]} className="bg-tone-fg" />
        <ArtText as="h2" id="venue-title" x={540} y={297} size="lg" font="display">
          {venueInfo.title}
        </ArtText>
      </div>

      {/* Địa chỉ và nút bản đồ nằm dưới bản vẽ ngôi nhà */}
      <div data-reveal className="absolute inset-0">
        <ArtText as="address" x={540} y={1549} size="sm" className="not-italic">
          {venue.address}
        </ArtText>
        {venue.mapUrl ? (
          <ArtBox
            as="a"
            href={venue.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            box={[380, 1599, 700, 1676]}
            className="flex items-center justify-center rounded-btn bg-ivory font-body text-art-sm font-medium text-crimson shadow-paper"
          >
            {venue.mapLabel}
          </ArtBox>
        ) : null}
      </div>
    </SectionWrapper>
  );
}
