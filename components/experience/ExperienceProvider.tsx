"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { OPEN_EVENT } from "@/components/ui/Motion";
import { music } from "@/content/client";

type ExperienceValue = {
  /** Màn loader đã tải xong Hero và nhường chỗ chưa. */
  ready: boolean;
  /** Thiệp đã mở chưa — màn Intro ẩn đi và trang mở khoá cuộn khi true. */
  opened: boolean;
  /** Có file nhạc và phát được không. False thì nút nhạc tự ẩn. */
  hasAudio: boolean;
  musicOn: boolean;
  finishPreload: () => void;
  open: () => void;
  /**
   * Bật nhạc mà chưa mở thiệp. Dành cho màn mở thiệp có hoạt cảnh: nhạc phải
   * phát ngay trong cú chạm (trình duyệt điện thoại đòi vậy), còn `open()`
   * chỉ gọi khi hoạt cảnh chạy xong.
   */
  startMusic: () => void;
  toggleMusic: () => void;
};

const ExperienceContext = createContext<ExperienceValue | null>(null);

export function useExperience() {
  const value = useContext(ExperienceContext);
  if (!value) throw new Error("useExperience phải nằm trong <ExperienceProvider>");
  return value;
}

/**
 * Giữ bốn thứ đi liền nhau: màn preload, cổng mở thiệp, nhạc nền, và khoá cuộn.
 *
 * Nhạc BẮT BUỘC phải được gọi play() ngay trong cú chạm mở thiệp — trình
 * duyệt trên điện thoại chặn mọi lần phát nhạc không sinh từ thao tác của
 * người dùng. Vì vậy `open()` vừa mở thiệp vừa bật nhạc, chứ không tách ra.
 *
 * `gated` = false (không có section "intro") thì trang mở sẵn sau khi preload
 * xong, chỉ còn nút nhạc và khách phải tự bấm để bật.
 */
export function ExperienceProvider({
  gated,
  preload = false,
  children,
}: {
  gated: boolean;
  preload?: boolean;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(!preload);
  const [opened, setOpened] = useState(!gated);
  const [musicOn, setMusicOn] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const enabled = music.enabled && music.src !== "";

  // Khoá cuộn khi chưa preload xong hoặc thiệp chưa mở.
  useEffect(() => {
    document.body.dataset.locked = ready && opened ? "false" : "true";
    return () => {
      document.body.dataset.locked = "false";
    };
  }, [ready, opened]);

  // Trang không có cổng mở thiệp: đợi preload xong rồi mới chạy hiệu ứng mở hero.
  useEffect(() => {
    if (!gated && ready) window.dispatchEvent(new Event(OPEN_EVENT));
  }, [gated, ready]);

  // Luôn bắt đầu từ đầu trang, thay vì để trình duyệt nhớ vị trí cuộn cũ.
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);
  }, []);

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio(music.src);
      audio.loop = true;
      audio.volume = music.volume;
      audio.addEventListener("canplaythrough", () => setHasAudio(true));
      // Chưa có file nhạc thì im lặng bỏ qua, không làm vỡ phần còn lại.
      audio.addEventListener("error", () => setHasAudio(false));
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const finishPreload = useCallback(() => {
    setReady(true);
  }, []);

  const startMusic = useCallback(() => {
    if (!enabled) return;
    const audio = getAudio();
    if (!audio.paused) return;
    audio
      .play()
      .then(() => {
        setHasAudio(true);
        setMusicOn(true);
      })
      .catch(() => setMusicOn(false));
  }, [enabled, getAudio]);

  const open = useCallback(() => {
    setOpened(true);
    window.dispatchEvent(new Event(OPEN_EVENT));
    if (!enabled) return;
    const audio = getAudio();
    if (!audio.paused) return;
    audio
      .play()
      .then(() => {
        setHasAudio(true);
        setMusicOn(true);
      })
      .catch(() => setMusicOn(false));
  }, [enabled, getAudio]);

  /*
    Không có màn mở thiệp: tạo sẵn thẻ audio để nút nhạc hiện ra, và nếu
    `music.startOnFirstTouch` thì bật nhạc ở cú chạm / phím đầu tiên sau khi
    màn loader đã đóng — đó vẫn là một thao tác của người dùng.
  */
  useEffect(() => {
    if (gated || !ready || !enabled) return;
    const audio = getAudio();
    if (!music.startOnFirstTouch) return;

    const events = ["pointerdown", "touchend", "keydown"] as const;
    const start = () => {
      events.forEach((name) => window.removeEventListener(name, start));
      if (!audio.paused) return;
      audio
        .play()
        .then(() => {
          setHasAudio(true);
          setMusicOn(true);
        })
        .catch(() => setMusicOn(false));
    };
    events.forEach((name) => window.addEventListener(name, start, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, start));
  }, [gated, ready, enabled, getAudio]);

  const toggleMusic = useCallback(() => {
    if (!enabled) return;
    const audio = getAudio();
    if (musicOn) {
      audio.pause();
      setMusicOn(false);
      return;
    }
    audio
      .play()
      .then(() => {
        setHasAudio(true);
        setMusicOn(true);
      })
      .catch(() => setMusicOn(false));
  }, [enabled, getAudio, musicOn]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const value = useMemo(
    () => ({
      ready,
      opened,
      hasAudio: enabled && hasAudio,
      musicOn,
      finishPreload,
      open,
      startMusic,
      toggleMusic,
    }),
    [ready, opened, enabled, hasAudio, musicOn, finishPreload, open, startMusic, toggleMusic],
  );

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>;
}
