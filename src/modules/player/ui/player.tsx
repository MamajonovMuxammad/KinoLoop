"use client";

import { ArrowLeft, RotateCw, SkipForward, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Watch } from "@/modules/video";
import { Button } from "@/ui/button";
import { IMAGE_HOST } from "@/ui/image-host";
import { formatTime } from "../format-time";
import { keyAction, type KeyAction } from "../keys";
import { resumeAt } from "../progress";
import { Controls, type Actions } from "./controls";
import { iconButton } from "./icon-button";
import { hasOpenMenu } from "./menu";
import { NextUp } from "./next-up";
import { loadMark } from "./progress-store";
import { loadSettings, saveSettings } from "./settings";
import { Spinner, WatchSkeleton } from "./spinner";
import { Timeline } from "./timeline";
import { TouchArea } from "./touch-area";
import { useAwake } from "./use-awake";
import { useMedia } from "./use-media";
import { useSaving } from "./use-saving";
import { useSource } from "./use-source";
import { useSubtitles } from "./use-subtitles";

const never = () => () => {};

/** Next.js прячет прошлую страницу, а не удаляет. Поэтому при уходе плеер собираем заново: он не играет в фоне и возвращается со свежим местом. */
export function Player({ watch }: { watch: Watch }) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);
  // Место, громкость и размер экрана знает только браузер, поэтому сервер плеер не собирает.
  const isBrowser = useSyncExternalStore(never, () => true, () => false);
  return isBrowser ? <Screen key={visit} watch={watch} /> : <WatchSkeleton />;
}

type FullscreenVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

const onFullscreenChange = (listener: () => void) => {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
};
const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));

function Screen({ watch }: { watch: Watch }) {
  const { slug, id, name, episode, episodes, videos, backdropPath } = watch;
  const router = useRouter();
  const ref = useRef<HTMLVideoElement>(null);
  const code = episode?.code ?? null;
  const next = episode ? episodes[episodes.findIndex((item) => item.code === code) + 1] : undefined;

  const media = useMedia(ref);
  const source = useSource(ref, videos, () => resumeAt(loadMark(id, code)));
  useSaving(ref, source.isReady, id, code);
  const subtitles = useSubtitles(ref);
  const { awake, wake, sleep } = useAwake();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [hasKeyboardFocus, setKeyboardFocus] = useState(false);
  const [stays, setStays] = useState(false);
  const isFullscreen = useSyncExternalStore(
    onFullscreenChange,
    () => document.fullscreenElement !== null,
    () => false,
  );
  const canFloat = useSyncExternalStore(
    never,
    () => document.pictureInPictureEnabled === true,
    () => false,
  );

  const isVisible = awake || media.paused || isMenuOpen || hasKeyboardFocus;
  const offersNext = media.ended && next !== undefined && !stays;
  const isShown = isVisible || offersNext || source.failed;
  const { introStart, introEnd, isTest } = source.current;
  const inIntro = introStart !== null && introEnd !== null && media.time >= introStart && media.time < introEnd - 1;

  useEffect(() => {
    const { volume, muted } = loadSettings();
    Object.assign(ref.current!, { volume, muted });
    wake();
  }, [wake]);

  const seek = (time: number) => {
    const video = ref.current!;
    if (source.isReady.current) video.currentTime = clamp(time, video.duration || 0);
    wake();
  };
  const playNext = useCallback(() => {
    if (next) router.replace(`/watch/${slug}/${next.code}`);
  }, [next, router, slug]);

  const actions: Actions = {
    toggle() {
      const video = ref.current!;
      setStays(false);
      if (video.paused) video.play().catch(() => {});
      else video.pause();
      wake();
    },
    skip: (by) => seek(ref.current!.currentTime + by),
    setVolume(volume) {
      Object.assign(ref.current!, { volume, muted: false });
      saveSettings({ volume, muted: false });
      wake();
    },
    mute() {
      const video = ref.current!;
      video.muted = !video.muted;
      saveSettings({ muted: video.muted });
      wake();
    },
    setRate(rate) {
      // defaultPlaybackRate переживает смену качества.
      Object.assign(ref.current!, { defaultPlaybackRate: rate, playbackRate: rate });
    },
    fullscreen() {
      const video: FullscreenVideo = ref.current!;
      if (document.fullscreenElement) void document.exitFullscreen();
      // Вся страница, а не видео: иначе полный экран закроется на следующей серии.
      else if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(() => {});
      else video.webkitEnterFullscreen?.();
    },
    pictureInPicture: canFloat
      ? () => {
          const change = document.pictureInPictureElement ? document.exitPictureInPicture() : ref.current!.requestPictureInPicture();
          change.catch(() => {});
        }
      : null,
  };

  function run(action: KeyAction) {
    const video = ref.current!;
    if (action.type === "skip") actions.skip(action.by);
    else if (action.type === "jump") seek(video.duration * action.to);
    else if (action.type === "volume") actions.setVolume(Math.round(clamp((video.muted ? 0 : video.volume) + action.by, 1) * 20) / 20);
    else if (action.type === "subtitles") subtitles.toggle();
    else if (action.type === "next") playNext();
    else actions[action.type]();
    wake();
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    const action = keyAction(event);
    if (!action || hasOpenMenu() || source.failed || offersNext || target.matches("input, select, textarea")) return;
    // Пробел на кнопке нажимает её саму.
    if (event.code === "Space" && target.closest("button, a")) return;
    event.preventDefault();
    // Удерживать имеет смысл только перемотку и громкость.
    if (event.repeat && action.type !== "skip" && action.type !== "volume") return;
    run(action);
  });
  useEffect(() => {
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main
      className={`fixed inset-0 overflow-hidden bg-bg select-none ${isShown ? "" : "cursor-none"}`}
      onPointerMove={(event) => {
        if (event.pointerType === "mouse" && (event.movementX || event.movementY)) wake();
      }}
    >
      <video
        ref={ref}
        playsInline
        preload="auto"
        poster={!media.started && backdropPath ? `${IMAGE_HOST}/t/p/w1280${backdropPath}` : undefined}
        aria-label={name}
        className="absolute inset-0 size-full object-contain"
      >
        {source.current.subtitles.map((track) => (
          <track key={track.url} kind="subtitles" src={track.url} srcLang={track.lang} label={track.label} />
        ))}
      </video>

      <TouchArea
        onToggle={actions.toggle}
        onFullscreen={actions.fullscreen}
        onSkip={actions.skip}
        onTap={isVisible ? sleep : wake}
      />
      {media.waiting && !source.failed && <Spinner />}
      {subtitles.text && (
        <p
          className={`pointer-events-none absolute inset-x-0 mx-auto w-fit max-w-[min(90%,40ch)] rounded-frame bg-black/70 px-3 py-1 text-center text-section font-normal text-balance whitespace-pre-line transition-[bottom] duration-200 ease-ui ${isVisible ? "bottom-32" : "bottom-8"}`}
        >
          {subtitles.text}
        </p>
      )}

      {offersNext && <NextUp episode={next} onPlay={playNext} onCancel={() => setStays(true)} />}
      {source.failed && <Failure time={source.getPlace()} onRetry={source.retry} />}

      <div
        // Прозрачные места пропускают нажатия к кадру, спрятанные кнопки тоже.
        data-shown={isShown || undefined}
        className="group/ui pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 data-shown:opacity-100"
        onFocus={(event) => setKeyboardFocus(event.target.matches(":focus-visible"))}
        onBlur={() => setKeyboardFocus(false)}
      >
        <header className="player-top player-edges absolute inset-x-0 top-0 flex items-center gap-3 pt-[max(12px,env(safe-area-inset-top))] pb-10">
          <Link
            href={`/title/${slug}`}
            aria-label="Назад к описанию"
            className={`${iconButton} -ml-2.5 group-data-shown/ui:pointer-events-auto`}
            onClick={() => document.fullscreenElement && void document.exitFullscreen()}
          >
            <ArrowLeft size={22} strokeWidth={1.75} aria-hidden />
          </Link>
          <div className={`min-w-0 leading-snug ${isTest ? "pr-36" : ""}`}>
            <h1 className="truncate font-semibold">{name}</h1>
            {episode && (
              <p className="truncate text-caption text-white/78">
                {episode.season} сезон, {episode.number} серия
              </p>
            )}
          </div>
        </header>
        {!source.failed && !offersNext && (
          <div className="player-bottom player-edges absolute inset-x-0 bottom-0 pt-16 pb-[max(12px,env(safe-area-inset-bottom))]">
            <div className="group-data-shown/ui:pointer-events-auto">
              <Timeline time={media.time} duration={media.duration} buffered={media.buffered} onSeek={seek} />
              <Controls
                watch={watch}
                next={next}
                media={media}
                source={source}
                subtitles={subtitles}
                actions={actions}
                isFullscreen={isFullscreen}
                onMenu={setMenuOpen}
              />
            </div>
          </div>
        )}
      </div>

      {inIntro && !source.failed && (
        <Button
          variant="primary"
          icon={SkipForward}
          onClick={() => seek(introEnd)}
          className="absolute right-[max(clamp(16px,3vw,40px),env(safe-area-inset-right))] bottom-32"
        >
          Пропустить заставку
        </Button>
      )}
      {/* Пометка видна всегда, даже когда управление спрятано. */}
      {isTest && (
        <p className="pointer-events-none absolute top-[max(18px,calc(env(safe-area-inset-top)+6px))] right-[max(clamp(16px,3vw,40px),env(safe-area-inset-right))] rounded-full bg-surface/90 px-4 py-1.5 text-caption">
          Тестовое видео
        </p>
      )}
    </main>
  );
}

function Failure({ time, onRetry }: { time: number; onRetry: () => void }) {
  return (
    <div role="alert" className="absolute inset-0 grid place-items-center bg-black/80 px-gutter text-center">
      <div className="max-w-md">
        <TriangleAlert size={34} strokeWidth={1.75} aria-hidden className="mx-auto mb-5 text-error" />
        <h2 className="mb-2 text-section">Видео не загрузилось</h2>
        <p className="text-text-2">
          Проверьте интернет и повторите.
          {time >= 1 && ` Продолжим с ${formatTime(time)}.`}
        </p>
        <Button variant="primary" icon={RotateCw} className="mt-6" onClick={onRetry}>
          Повторить
        </Button>
      </div>
    </div>
  );
}
