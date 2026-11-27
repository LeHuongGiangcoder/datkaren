import { ArtBox, ArtText } from "@/components/ui/Art";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { agenda } from "@/content/client";

/** Baseline của giờ và tên từng mốc, theo toạ độ artboard. */
const ROWS = [
  { time: 600, title: 653 },
  { time: 1032, title: 1085 },
  { time: 1483, title: 1536 },
];
/** Hai đoạn nối giữa ba mốc: [đầu, cuối] của vạch dọc. */
const LINKS = [
  [699, 948],
  [1146, 1395],
];

/**
 * Trình tự buổi lễ (layout3): khung vàng, ba mốc giờ nối bằng vạch dọc có
 * chấm ở hai đầu. Khung và lan trắng là hoạ tiết trong `design.agenda`.
 */
export function Agenda() {
  return (
    <SectionWrapper section="agenda" artboard labelledBy="agenda-title">
      <div data-reveal className="absolute inset-0">
        <ArtText as="h2" id="agenda-title" x={562} y={336} size="lg" font="display">
          {agenda.title}
        </ArtText>
        <ArtBox box={[401, 365, 723, 368]} className="bg-tone-fg" />
        <ArtText x={562} y={424} size="sm" className="font-light italic">
          {agenda.subtitle}
        </ArtText>
      </div>

      <ol className="contents">
        {agenda.items.slice(0, ROWS.length).map((item, i) => (
          <li key={item.time} data-reveal data-reveal-delay={i * 120} className="absolute inset-0">
            <ArtText as="span" x={540} y={ROWS[i].time} size="lg" font="display" className="block">
              {item.time}
            </ArtText>
            <ArtText as="span" x={540} y={ROWS[i].title} size="sm" className="block">
              {item.title}
            </ArtText>
          </li>
        ))}
      </ol>

      <div aria-hidden data-reveal className="absolute inset-0">
        {LINKS.map(([from, to]) => (
          <div key={from}>
            <ArtBox box={[539, from, 541, to]} className="bg-tone-fg" />
            <ArtBox box={[532, from - 8, 548, from + 8]} className="rounded-full bg-tone-fg" />
            <ArtBox box={[532, to - 8, 548, to + 8]} className="rounded-full bg-tone-fg" />
          </div>
        ))}
      </div>
    </SectionWrapper>
  );
}
