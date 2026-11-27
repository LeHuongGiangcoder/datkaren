"use client";

import { useEffect, useState } from "react";

import { ArtText } from "@/components/ui/Art";

/**
 * Đếm ngược tới một mốc ISO, đặt bốn ô ngày · giờ · phút · giây lên artboard.
 *
 * Lúc render trên server chưa biết giờ của khách, nên hiện "--" cho tới khi
 * trình duyệt chạy, tránh lệch hydrate.
 */
export function Countdown({
  to,
  cells,
  valueY,
  labelY,
}: {
  to: string;
  /** Tâm x và nhãn của bốn ô, theo thứ tự ngày · giờ · phút · giây. */
  cells: { x: number; label: string }[];
  valueY: number;
  labelY: number;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const pad = (n: number) => String(n).padStart(2, "0");
  let parts = ["--", "--", "--", "--"];
  if (now !== null) {
    const s = Math.floor(Math.max(0, new Date(to).getTime() - now) / 1000);
    parts = [
      pad(Math.floor(s / 86400)),
      pad(Math.floor((s % 86400) / 3600)),
      pad(Math.floor((s % 3600) / 60)),
      pad(s % 60),
    ];
  }

  return (
    <>
      {cells.map((cell, i) => (
        <div key={cell.label}>
          <ArtText x={cell.x} y={valueY} size="lg" font="display" className="tabular-nums">
            {parts[i]}
          </ArtText>
          <ArtText x={cell.x} y={labelY} size="sm">
            {cell.label}
          </ArtText>
        </div>
      ))}
    </>
  );
}
