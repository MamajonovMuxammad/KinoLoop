import { useLayoutEffect, type RefObject } from "react";
import { saveMark } from "./progress-store";

const EVERY = 10;

/** Место сохраняется каждые 10 секунд, на паузе и при уходе со страницы. */
export function useSaving(ref: RefObject<HTMLVideoElement | null>, isReady: RefObject<boolean>, titleId: number, episode: string | null) {
  // Очистка layout-эффекта идёт раньше обычных: видео ещё на месте, его время можно прочитать.
  useLayoutEffect(() => {
    const video = ref.current!;
    let savedAt = video.currentTime;
    const save = () => {
      if (!isReady.current) return;
      savedAt = video.currentTime;
      saveMark(titleId, episode, savedAt, video.duration);
    };
    const onTime = () => Math.abs(video.currentTime - savedAt) >= EVERY && save();
    const onHide = () => document.visibilityState === "hidden" && save();
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("pause", save);
    // Раньше, чем useSource начнёт разбирать ошибку: видео ещё помнит место.
    video.addEventListener("error", save);
    video.addEventListener("seeked", onTime);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", save);
    return () => {
      save();
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("pause", save);
      video.removeEventListener("error", save);
      video.removeEventListener("seeked", onTime);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
    };
  }, [ref, isReady, titleId, episode]);
}
