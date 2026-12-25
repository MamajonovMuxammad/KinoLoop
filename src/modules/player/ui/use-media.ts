import { useEffect, useState, type RefObject } from "react";

const initial = {
  paused: true, ended: false, waiting: true, time: 0, duration: 0, buffered: 0, volume: 1, muted: false, rate: 1,
  /** Кадр фильма уже был на экране, заставка больше не нужна. */
  started: false,
};
export type Media = typeof initial;

const events = [
  "play", "playing", "pause", "ended", "waiting", "canplay", "seeking", "seeked", "timeupdate", "progress",
  "loadedmetadata", "durationchange", "volumechange", "ratechange", "emptied",
];

function read(video: HTMLVideoElement, old: Media): Media {
  const { buffered } = video;
  // Пока меняется качество, у видео нет ни места, ни длины. Полоса не должна прыгать к началу.
  const isEmpty = video.readyState === HTMLMediaElement.HAVE_NOTHING;
  const time = isEmpty ? old.time : video.currentTime;
  const ranges = Array.from({ length: buffered.length }, (_, i) => [buffered.start(i), buffered.end(i)]);
  return {
    paused: video.paused,
    ended: video.ended,
    waiting: video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA && !video.ended,
    time,
    duration: isEmpty ? old.duration : Number.isFinite(video.duration) ? video.duration : 0,
    // Загруженный кусок, внутри которого мы сейчас. Соседние куски не продолжают просмотр.
    buffered: ranges.find(([start, end]) => start <= time + 0.5 && end >= time)?.[1] ?? 0,
    volume: video.volume,
    muted: video.muted,
    rate: video.playbackRate,
    started: old.started || video.currentTime > 0,
  };
}

/** Состояние тега video. Источник правды всегда он сам. */
export function useMedia(ref: RefObject<HTMLVideoElement | null>): Media {
  const [media, setMedia] = useState(initial);
  useEffect(() => {
    const video = ref.current!;
    const update = () => setMedia((old) => read(video, old));
    for (const name of events) video.addEventListener(name, update);
    return () => {
      for (const name of events) video.removeEventListener(name, update);
    };
  }, [ref]);
  return media;
}
