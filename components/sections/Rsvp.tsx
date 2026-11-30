"use client";

import { useState, type FormEvent, type ReactNode } from "react";

import { useGuest } from "@/components/experience/GuestProvider";
import { ArtBox, ArtText } from "@/components/ui/Art";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { rsvp } from "@/content/client";

type Status = "idle" | "sending" | "sent" | "error";

/**
 * Form RSVP (layout5) — thẻ kem viền nhũ vàng, các dòng điền kẻ chấm.
 *
 * Dữ liệu đi thẳng tới Glow RSVP Hub theo đúng hợp đồng trong skill glow-rsvp:
 *
 *   • POST, Content-Type `text/plain;charset=utf-8` — để Apps Script không
 *     dính CORS preflight (nó không trả lời được preflight).
 *   • Body là MỘT object phẳng: `client` + đúng các field của form.
 *   • Không gửi key rỗng và không gửi state của giao diện (status, step…).
 *   • Hub tự đổi "yes"/"no" thành Có/Không, nên gửi nguyên chuỗi đó.
 *
 * Thêm hay đổi tên field ở đây thì phải chạy lại:
 *   ~/glow-tools/glow-rsvp.sh fields datkaren --fields "key=Nhãn;…"
 *
 * Mọi vị trí là toạ độ artboard đo từ file thiết kế.
 */
export function Rsvp() {
  const { guest } = useGuest();
  const [status, setStatus] = useState<Status>("idle");
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [side, setSide] = useState<string>(rsvp.fields.side.options[0]);

  const personalized = rsvp.mode === "personalized";
  const fields = rsvp.fields;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const going = attending === "yes";
    const guestsRaw = Number.parseInt(String(data.get("guests") ?? ""), 10);

    // Thứ tự các key ở đây chính là thứ tự cột trong Sheet của khách.
    const values: Record<string, string | number> = {
      name: guest?.name ?? String(data.get("name") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      side,
      attending,
      guests: going ? (Number.isFinite(guestsRaw) && guestsRaw > 0 ? guestsRaw : 1) : 0,
      diet: String(data.get("diet") ?? "").trim(),
      message: String(data.get("message") ?? "").trim(),
    };

    // Khách vào bằng link mời riêng: gửi kèm slug để hub ghi đúng dòng của họ.
    if (personalized && guest?.slug) values.slug = guest.slug;

    // Không gửi key rỗng — cột trống trong Sheet là rác.
    for (const [key, value] of Object.entries(values)) {
      if (value === "") delete values[key];
    }

    setStatus("sending");

    if (!rsvp.endpoint || !rsvp.client) {
      console.info("[rsvp] chưa nối hub, dữ liệu sẽ gửi:", values);
      setStatus("sent");
      return;
    }

    try {
      const res = await fetch(rsvp.endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ client: rsvp.client, ...values }),
      });
      const payload = (await res.json()) as { ok?: boolean };
      setStatus(payload?.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <SectionWrapper section="rsvp" artboard labelledBy="rsvp-title">
      <h2 id="rsvp-title" data-reveal className="absolute inset-0 text-ink">
        <ArtText as="span" x={540} y={232} size="lg" font="display" className="block">
          {rsvp.title[0]}
        </ArtText>
        <ArtText as="span" x={540} y={304} size="lg" font="display" className="block">
          {rsvp.title[1]}
        </ArtText>
      </h2>

      {status === "sent" ? (
        <div role="status" className="absolute inset-0 text-ink">
          <ArtText x={540} y={800} size="lg" font="display">
            {rsvp.successTitle}
          </ArtText>
          {rsvp.successNote.map((line, i) => (
            <ArtText key={line} x={540} y={900 + i * 50} size="sm">
              {line}
            </ArtText>
          ))}
          <ArtBox
            as="button"
            type="button"
            box={[334, 1060, 746, 1137]}
            onClick={() => setStatus("idle")}
            className="rounded-btn bg-crimson font-body text-art-sm text-surface"
          >
            {rsvp.editAgain}
          </ArtBox>
        </div>
      ) : null}

      {/*
        Gửi xong thì giấu form chứ không gỡ: Motion chỉ làm hiện `data-reveal` một
        lần, gắn lại là form kẹt ở opacity 0. Giữ lại cũng để khách bấm sửa vẫn
        thấy nguyên những gì đã điền.
      */}
      <form
        onSubmit={handleSubmit}
        data-reveal
        hidden={status === "sent"}
        className="absolute inset-0 text-ink"
      >
        {/*
          Nhịp dọc đều: mỗi câu hỏi cách câu trước 90px (khổ thiết kế) tính từ
          đáy khối trước. Mọi nhãn và ô nhập căn trái ở cùng một cột (X).
        */}
        <Label y={384} htmlFor="rsvp-name">
          {fields.name.label}
        </Label>
        <ArtBox box={[X, 392, XR, 456]} className="rule-dotted">
          <input
            id="rsvp-name"
            name="name"
            required
            autoComplete="name"
            maxLength={80}
            defaultValue={personalized ? guest?.name : undefined}
            readOnly={personalized && Boolean(guest)}
            className="art-input"
          />
        </ArtBox>

        <Label y={546} htmlFor="rsvp-phone">
          {fields.phone.label}
        </Label>
        <ArtBox box={[X, 554, XR, 618]} className="rule-dotted">
          <input
            id="rsvp-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            className="art-input"
          />
        </ArtBox>

        <fieldset>
          <legend className="sr-only">{fields.side.label}</legend>
          <Label aria-hidden y={708}>
            {fields.side.label}
          </Label>
          {fields.side.options.slice(0, 2).map((option, i) => (
            <Radio
              key={option}
              name="side"
              value={option}
              checked={side === option}
              onChange={() => setSide(option)}
              x={i === 0 ? X : X + 236}
              y={758}
              baseline={782}
            >
              {option}
            </Radio>
          ))}
        </fieldset>

        <fieldset>
          <legend className="sr-only">{fields.attending.label}</legend>
          <Label aria-hidden y={878}>
            {fields.attending.label}
          </Label>
          {(["yes", "no"] as const).map((value, i) => (
            <Radio
              key={value}
              name="attending"
              value={value}
              checked={attending === value}
              onChange={() => setAttending(value)}
              x={i === 0 ? X : X + 236}
              y={928}
              baseline={952}
            >
              {fields.attending[value]}
            </Radio>
          ))}
        </fieldset>

        <Label y={1048} htmlFor="rsvp-guests">
          {fields.guests.label}
        </Label>
        <ArtBox box={[X, 1056, XR, 1120]} className="rule-dotted">
          <input
            id="rsvp-guests"
            name="guests"
            type="number"
            inputMode="numeric"
            min={1}
            max={20}
            disabled={attending === "no"}
            className="art-input disabled:text-tone-muted"
          />
        </ArtBox>

        <Label y={1210} htmlFor="rsvp-diet">
          {fields.diet.label}
        </Label>
        <ArtBox box={[X, 1218, XR, 1282]} className="rule-dotted">
          <input
            id="rsvp-diet"
            name="diet"
            maxLength={160}
            placeholder={fields.diet.placeholder}
            className="art-input"
          />
        </ArtBox>

        <Label y={1372} htmlFor="rsvp-message">
          {fields.message.label}
        </Label>
        <ArtBox box={[X, 1392, XR, 1512]} className="rounded-card border border-tone-line">
          <textarea
            id="rsvp-message"
            name="message"
            maxLength={600}
            className="art-input resize-none py-[0.4em]"
          />
        </ArtBox>

        <ArtBox
          as="button"
          type="submit"
          box={[394, 1567, 686, 1644]}
          disabled={status === "sending"}
          className="rounded-btn bg-crimson font-body text-art-sm text-surface shadow-paper disabled:bg-ink"
        >
          {status === "sending" ? rsvp.sending : rsvp.submit}
        </ArtBox>

        {status === "error" ? (
          <ArtText role="alert" x={540} y={1700} size="xs" className="text-crimson">
            {rsvp.errorNote}
          </ArtText>
        ) : null}
      </form>
    </SectionWrapper>
  );
}

/** Cột căn trái chung của nhãn và ô nhập, và mép phải của ô nhập (toạ độ artboard). */
const X = 262;
const XR = 842;

/** Nhãn một câu hỏi — chữ Foresta, căn trái ở cột X, đặt theo baseline như thiết kế. */
function Label({
  y,
  htmlFor,
  children,
  ...rest
}: {
  y: number;
  htmlFor?: string;
  children: ReactNode;
  "aria-hidden"?: boolean;
}) {
  return (
    <ArtText as="label" htmlFor={htmlFor} x={X} y={y} size="md" font="display" align="left" {...rest}>
      {children}
    </ArtText>
  );
}

/**
 * Một lựa chọn tròn như trên thiệp giấy: chấm đặc khi chọn, vòng rỗng khi
 * không. Vùng chạm phủ cả chấm lẫn chữ; ô radio thật ẩn đi nhưng vẫn nhận
 * bàn phím và trình đọc màn hình.
 */
function Radio({
  name,
  value,
  checked,
  onChange,
  x,
  y,
  baseline,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  x: number;
  y: number;
  baseline: number;
  children: ReactNode;
}) {
  return (
    <>
      <ArtBox
        aria-hidden
        box={[x, y, x + 26, y + 26]}
        className={`rounded-full border-2 border-crimson ${checked ? "bg-crimson" : ""}`}
      />
      <ArtText aria-hidden x={x + 39} y={baseline} size="sm" align="left">
        {children}
      </ArtText>
      <ArtBox
        as="label"
        box={[x - 12, y - 30, x + 210, y + 56]}
        className="cursor-pointer rounded-card has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-crimson"
      >
        <input
          type="radio"
          name={name}
          value={value}
          checked={checked}
          onChange={onChange}
          className="sr-only"
        />
        <span className="sr-only">{children}</span>
      </ArtBox>
    </>
  );
}
