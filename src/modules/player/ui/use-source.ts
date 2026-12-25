import type Hls from "hls.js";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Video } from "@/modules/video";
import { pickHeight } from "../quality";
import { loadSettings, saveSettings } from "./settings";

type AudioTrack = { id: number; name: string };
type Stream = { heights: number[]; playing: number | null; tracks: AudioTrack[]; track: number };

const noStream: Stream = { heights: [], playing: null, tracks: [], track: -1 };

/** Кадр растянут на весь экран, его высота не больше короткой стороны. */
const screenHeight = () => Math.min(screen.width, screen.height) * devicePixelRatio;

async function openStream(
  video: HTMLVideoElement,
  { url, start, onChange, onFail }: { url: string; start: number; onChange: (change: Partial<Stream>) => void; onFail: () => void },
  isStale: () => boolean,
): Promise<Hls | null> {
  const { default: Hls } = await import("hls.js");
  if (isStale()) return null;
  if (!Hls.isSupported()) {
    // Старый iPhone: поток играет сам Safari, качество тоже выбирает он.
    video.src = url;
    return null;
  }
  const usual = Hls.DefaultConfig.fragLoadPolicy.default;
  const hls = new Hls({
    startPosition: start || -1,
    capLevelToPlayerSize: true,
    // По умолчанию при обрыве связи зритель минуту смотрит на загрузку.
    fragLoadPolicy: { default: { ...usual, errorRetry: { maxNumRetry: 3, retryDelayMs: 1000, maxRetryDelayMs: 4000 } } },
  });
  hls.subtitleDisplay = false;
  let recovered = false;
  hls.on(Hls.Events.ERROR, (_, { fatal, type }) => {
    if (!fatal) return;
    if (type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
      recovered = true;
      hls.recoverMediaError();
    } else onFail();
  });
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    const heights = [...new Set(hls.levels.map((level) => level.height).filter(Boolean))];
    onChange({ heights });
    const { height } = loadSettings();
    if (height) setLevel(hls, heights, height);
  });
  hls.on(Hls.Events.LEVEL_SWITCHED, (_, { level }) => onChange({ playing: hls.levels[level]?.height ?? null }));
  const readTracks = () => onChange({ tracks: hls.audioTracks.map(({ id, name }) => ({ id, name })), track: hls.audioTrack });
  hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, readTracks);
  hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, readTracks);
  hls.loadSource(url);
  hls.attachMedia(video);
  return hls;
}

function setLevel(hls: Hls, heights: number[], height: number | null) {
  const target = height && pickHeight(heights, height, 0);
  hls.nextLevel = target ? hls.levels.findIndex((level) => level.height === target) : -1;
}

/**
 * Включает видео и держит место: оно не теряется при смене качества, озвучки и после ошибки.
 * startAt: откуда начать в первый раз.
 */
export function useSource(ref: RefObject<HTMLVideoElement | null>, videos: Video[], startAt: () => number) {
  const [settings] = useState(loadSettings);
  const voices = [...new Set(videos.map((video) => video.label))];
  const [voice, setVoice] = useState(() => (voices.includes(settings.voice) ? settings.voice : voices[0]));
  const [wanted, setWanted] = useState(settings.height);
  const [stream, setStream] = useState(noStream);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const files = videos.filter((video) => video.label === voice);
  const fileHeights = files.flatMap((file) => file.height ?? []);
  const [screenSize] = useState(screenHeight);
  const height = pickHeight(fileHeights, wanted, screenSize);
  const current = files.find((file) => file.height === height) ?? files[0];
  const { url, kind } = current;

  const hls = useRef<Hls | null>(null);
  /** Место и пауза на время смены источника. null: ещё не начинали. */
  const place = useRef<{ time: number; play: boolean } | null>(null);
  /** Видео уже стоит на нужном месте, его время можно сохранять. */
  const isReady = useRef(false);

  useEffect(() => {
    const video = ref.current!;
    const { time, play } = (place.current ??= { time: startAt(), play: true });
    let stale = false;
    const fail = () => {
      if (stale) return;
      // Место запоминаем до того, как видео выгрузят.
      if (isReady.current) place.current = { time: video.currentTime, play: true };
      isReady.current = false;
      setFailed(true);
    };
    const begin = () => {
      if (time > 0) video.currentTime = time;
      isReady.current = true;
      // Браузер может запретить звук без нажатия. Тогда видео стоит на паузе с видимой кнопкой.
      if (play) video.play().catch(() => {});
    };
    // Ошибки потока разбирает hls.js.
    const onError = () => hls.current ?? fail();
    video.addEventListener("loadedmetadata", begin, { once: true });
    video.addEventListener("error", onError);
    if (kind === "hls") {
      openStream(video, { url, start: time, onChange: (change) => !stale && setStream((old) => ({ ...old, ...change })), onFail: fail }, () => stale)
        .then((opened) => (hls.current = opened), fail);
    } else video.src = url;

    return () => {
      stale = true;
      if (isReady.current) place.current = { time: video.ended ? 0 : video.currentTime, play: !video.paused || video.ended };
      isReady.current = false;
      video.removeEventListener("loadedmetadata", begin);
      video.removeEventListener("error", onError);
      hls.current?.destroy();
      hls.current = null;
      setStream(noStream);
      video.removeAttribute("src");
      video.load();
    };
    // startAt нужен один раз, дальше место помнит place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, url, kind, attempt]);

  const isStream = kind === "hls";
  const heights = isStream ? stream.heights : fileHeights;
  return {
    current,
    isReady,
    failed,
    /** Где остановились, пока видео не загружено. */
    getPlace: () => place.current?.time ?? 0,
    retry() {
      if (place.current) place.current.play = true;
      setFailed(false);
      setAttempt(attempt + 1);
    },
    heights: heights.toSorted((a, b) => b - a),
    /** Что выбрал человек. null: выбирает плеер. */
    chosenHeight: wanted && pickHeight(heights, wanted, 0),
    playingHeight: isStream ? stream.playing : height,
    setHeight(next: number | null) {
      setWanted(next);
      saveSettings({ height: next });
      if (hls.current) setLevel(hls.current, stream.heights, next);
    },
    voices: voices.map((name) => name ?? "Основная"),
    voice: voice ?? "Основная",
    setVoice(name: string) {
      const next = voices.find((item) => (item ?? "Основная") === name) ?? null;
      setVoice(next);
      saveSettings({ voice: next });
    },
    tracks: stream.tracks,
    track: stream.track,
    setTrack(id: number) {
      if (hls.current) hls.current.audioTrack = id;
    },
  };
}

export type Source = ReturnType<typeof useSource>;
