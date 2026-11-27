import { ArtBox, ArtText } from "@/components/ui/Art";
import { Countdown } from "@/components/ui/Countdown";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { ceremony, venue, weddingInfo } from "@/content/client";

/** Tâm bốn ô đếm ngược và ba vạch ngăn giữa chúng, theo toạ độ artboard. */
const CELLS = [226, 420, 639, 846];
const SEPARATORS = [320, 533, 749];

/**
 * Thông tin buổi lễ (layout2): đếm ngược, thẻ đỏ ngày giờ, địa điểm tư gia.
 * Thẻ đỏ, hoa, bản vẽ ngôi nhà là hoạ tiết trong `design.weddingInfo`.
 */
export function WeddingInfo() {
  return (
    <SectionWrapper section="weddingInfo" artboard labelledBy="info-title">
      <div data-reveal className="absolute inset-0">
        <ArtText as="h2" id="info-title" x={540} y={180} size="sm" className="font-medium text-ink">
          {weddingInfo.title}
        </ArtText>
        <ArtBox box={[314, 200, 766, 203]} className="bg-crimson" />
      </div>

      <div data-reveal role="timer" aria-label={weddingInfo.countdownNote} className="absolute inset-0 text-ink">
        <Countdown
          to={ceremony.startISO}
          cells={CELLS.map((x, i) => ({ x, label: weddingInfo.countdownLabels[i] }))}
          valueY={326}
          labelY={373}
        />
        {SEPARATORS.map((x) => (
          <ArtBox key={x} box={[x - 1, 267, x + 1, 391]} className="bg-crimson" />
        ))}
        <ArtText x={539} y={462} size="sm" className="italic text-ink">
          {weddingInfo.countdownNote}
        </ArtText>
      </div>

      <div data-reveal className="absolute inset-0 text-ivory">
        <ArtText x={542} y={728} size="sm" className="font-medium">
          {weddingInfo.attendLabel}
        </ArtText>
        <ArtText x={543} y={834} size="xl" font="display">
          {weddingInfo.date}
        </ArtText>
        <ArtText x={542} y={942} size="sm">
          {weddingInfo.atLabel}
        </ArtText>
        <ArtText x={543} y={1039} size="xl" font="display">
          {weddingInfo.time}
        </ArtText>
      </div>

      <div data-reveal className="absolute inset-0 text-crimson">
        <ArtText x={540} y={1277} size="sm" className="font-medium">
          {weddingInfo.venueLead}
        </ArtText>
        <ArtBox box={[362, 1297, 718, 1300]} className="bg-crimson" />
        <ArtText as="h3" x={543} y={1388} size="xl" font="display">
          {weddingInfo.venueName}
        </ArtText>
        <ArtText as="address" x={540} y={1807} size="sm" className="not-italic">
          {venue.address}
        </ArtText>
      </div>
    </SectionWrapper>
  );
}
