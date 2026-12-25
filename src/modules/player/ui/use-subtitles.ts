import { useEffect, useState, type RefObject } from "react";
import { loadSettings, saveSettings } from "./settings";

const listTracks = (video: HTMLVideoElement) => [...video.textTracks].filter(({ kind }) => kind === "subtitles" || kind === "captions");

/** Субтитры рисуем сами: тогда они не прячутся под кнопками и везде выглядят одинаково. */
export function useSubtitles(ref: RefObject<HTMLVideoElement | null>) {
  const [names, setNames] = useState<string[]>([]);
  const [wanted, setWanted] = useState(() => loadSettings().subtitles);
  const [text, setText] = useState("");
  const chosen = wanted !== null && names.includes(wanted) ? wanted : null;

  useEffect(() => {
    const list = ref.current!.textTracks;
    const update = () => setNames(listTracks(ref.current!).map((track) => track.label));
    update();
    list.addEventListener("addtrack", update);
    list.addEventListener("removetrack", update);
    return () => {
      list.removeEventListener("addtrack", update);
      list.removeEventListener("removetrack", update);
    };
  }, [ref]);

  useEffect(() => {
    const video = ref.current!;
    const tracks = listTracks(video);
    const track = tracks.find(({ label }) => label === chosen);
    // hidden: браузер загружает текст и сообщает о репликах, но сам их не рисует.
    for (const item of tracks) item.mode = item === track ? "hidden" : "disabled";
    if (!track) return;
    const update = () => setText([...(track.activeCues ?? [])].map((cue) => (cue as VTTCue).getCueAsHTML().textContent).join("\n"));
    // Во весь экран на iPhone играет системный плеер, наш текст там не виден. Пусть рисует он.
    const showNative = () => (track.mode = "showing");
    const hideNative = () => (track.mode = "hidden");
    track.addEventListener("cuechange", update);
    video.addEventListener("webkitbeginfullscreen", showNative);
    video.addEventListener("webkitendfullscreen", hideNative);
    update();
    return () => {
      video.removeEventListener("webkitbeginfullscreen", showNative);
      video.removeEventListener("webkitendfullscreen", hideNative);
      track.removeEventListener("cuechange", update);
      setText("");
    };
  }, [ref, names, chosen]);

  function choose(name: string | null) {
    setWanted(name);
    saveSettings({ subtitles: name });
  }

  return { names, chosen, text, choose, toggle: () => choose(chosen ? null : (names[0] ?? null)) };
}

export type Subtitles = ReturnType<typeof useSubtitles>;
