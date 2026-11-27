import { ExperienceProvider } from "@/components/experience/ExperienceProvider";
import { GuestProvider } from "@/components/experience/GuestProvider";
import { Loader } from "@/components/experience/Loader";
import { Agenda } from "@/components/sections/Agenda";
import { Dresscode } from "@/components/sections/Dresscode";
import { Gallery } from "@/components/sections/Gallery";
import { Hero } from "@/components/sections/Hero";
import { Intro } from "@/components/sections/Intro";
import { LoveStory } from "@/components/sections/LoveStory";
import { Rsvp } from "@/components/sections/Rsvp";
import { ThankYou } from "@/components/sections/ThankYou";
import { Venue } from "@/components/sections/Venue";
import { WeddingInfo } from "@/components/sections/WeddingInfo";
import { Motion } from "@/components/ui/Motion";
import { MusicToggle } from "@/components/ui/MusicToggle";
import { loader, sections, type SectionId } from "@/content/client";

/**
 * Mỗi section một entry. Thêm section mới thì khai tên trong `SectionId`
 * (content/client.ts) rồi thêm một dòng ở đây — không sửa gì khác.
 */
const SECTIONS: Record<SectionId, () => React.ReactNode> = {
  intro: Intro,
  hero: Hero,
  loveStory: LoveStory,
  gallery: Gallery,
  weddingInfo: WeddingInfo,
  agenda: Agenda,
  dresscode: Dresscode,
  venue: Venue,
  rsvp: Rsvp,
  thankYou: ThankYou,
};

/** Màn mở thiệp phủ kín màn hình nên nó đứng ngoài <main>. */
const OVERLAYS: SectionId[] = ["intro"];

export default function Page() {
  const gated = sections.includes("intro");
  const overlays = sections.filter((id) => OVERLAYS.includes(id));
  const flow = sections.filter((id) => !OVERLAYS.includes(id));

  return (
    <GuestProvider>
      <ExperienceProvider gated={gated} preload={loader.enabled}>
        {/* Toàn bộ chuyển động của trang nằm ở đây, section không tự gọi GSAP */}
        <Motion />

        <Loader />

        {overlays.map((id) => {
          const Section = SECTIONS[id];
          return <Section key={id} />;
        })}

        {/* Một cột thiệp: tràn màn hình trên điện thoại, đứng giữa trên máy lớn */}
        <main className="mx-auto w-full max-w-column overflow-x-clip shadow-lift">
          {/* Thứ tự render đúng theo mảng `sections` trong content/client.ts; tăng dần z-index để mép giấy xé & hoa vắt mép luôn đè section phía trên */}
          {flow.map((id, index) => {
            const Section = SECTIONS[id];
            return (
              <div key={id} className="relative isolate" style={{ zIndex: index + 1 }}>
                <Section />
              </div>
            );
          })}
        </main>

        <MusicToggle />
      </ExperienceProvider>
    </GuestProvider>
  );
}
