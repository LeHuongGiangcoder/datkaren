import { ArtBox, ArtText } from "@/components/ui/Art";
import { Countdown } from "@/components/ui/Countdown";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { ceremony, weddingInfo } from "@/content/client";
import { googleCalendarUrl } from "@/lib/calendar";

/** Tâm bốn ô đếm ngược và ba vạch ngăn giữa chúng, theo toạ độ artboard. */
const CELLS = [226, 420, 639, 846];
const SEPARATORS = [320, 533, 749];

/**
 * Thông tin buổi lễ — phần thời gian: đèn chùm treo trên cùng, thẻ đỏ ngày
 * giờ, đếm ngược nằm dưới thẻ, cuối cùng là nút thêm vào lịch. Đèn chùm, thẻ đỏ và hoa là hoạ tiết trong
 * `design.weddingInfo` (toạ độ thẻ dời cùng khoảng với chữ trên thẻ).
 */
export function WeddingInfo() {
  return (
    <SectionWrapper section="weddingInfo" artboard labelledBy="info-title">
      {/* Cùng kiểu đầu section với Địa điểm (Venue.tsx) */}
      <div data-reveal className="absolute inset-0">
        <ArtText x={540} y={440} size="sm" className="font-medium">
          {weddingInfo.eyebrow}
        </ArtText>
        <ArtBox box={[379, 463, 701, 466]} className="bg-tone-fg" />
        <ArtText as="h2" id="info-title" x={540} y={550} size="lg" font="display">
          {weddingInfo.title}
        </ArtText>
      </div>

      <div data-reveal className="absolute inset-0 text-ivory">
        <ArtText x={542} y={829} size="sm" className="font-medium">
          {weddingInfo.attendLabel}
        </ArtText>
        <ArtText x={543} y={935} size="xl" font="display">
          {weddingInfo.date}
        </ArtText>
        <ArtText x={542} y={1043} size="sm">
          {weddingInfo.atLabel}
        </ArtText>
        <ArtText x={543} y={1140} size="xl" font="display">
          {weddingInfo.time}
        </ArtText>
      </div>

      <div data-reveal role="timer" aria-label={weddingInfo.countdownNote} className="absolute inset-0 text-ink">
        <Countdown
          to={ceremony.startISO}
          cells={CELLS.map((x, i) => ({ x, label: weddingInfo.countdownLabels[i] }))}
          valueY={1450}
          labelY={1497}
        />
        {SEPARATORS.map((x) => (
          <ArtBox key={x} box={[x - 1, 1391, x + 1, 1515]} className="bg-crimson" />
        ))}
        <ArtText x={539} y={1590} size="sm" className="italic text-ink">
          {weddingInfo.countdownNote}
        </ArtText>
      </div>

      <div data-reveal className="absolute inset-0">
        <ArtBox
          as="a"
          href={googleCalendarUrl()}
          target="_blank"
          rel="noopener noreferrer"
          box={[380, 1650, 700, 1727]}
          className="flex items-center justify-center rounded-btn bg-crimson font-body text-art-sm font-medium text-surface shadow-paper"
        >
          {weddingInfo.calendarLabel}
        </ArtBox>
      </div>
    </SectionWrapper>
  );
}
