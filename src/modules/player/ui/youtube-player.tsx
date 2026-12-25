"use client";

import { ArrowLeft, SkipForward, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import type { Watch } from "@/modules/video";
import { StateMessage } from "@/ui/state-message";
import { resumeAt } from "../progress";
import { iconButton } from "./icon-button";
import { loadMark, saveMark } from "./progress-store";
import { loadYouTubeApi, type YouTubePlayer as Api } from "./youtube-api";

const SAVE_EVERY_MS = 10_000;

/** Обычный плеер YouTube. Наши кнопки только над ним: перекрывать и менять его запрещают правила YouTube. */
export function YouTubePlayer({ watch, videoId }: { watch: Watch; videoId: string }) {
  const { slug, id, name, episode, episodes, videos } = watch;
  const code = episode?.code ?? null;
  const next = episode ? episodes[episodes.findIndex((item) => item.code === code) + 1] : undefined;
  const place = useRef<HTMLDivElement>(null);
  const [refused, setRefused] = useState(false);

  useLayoutEffect(() => {
    if (refused) return;
    let api: Api | undefined;
    let closed = false;
    const start = Math.floor(resumeAt(loadMark(id, code)));

    const frame = document.createElement("iframe");
    const params = new URLSearchParams({ autoplay: "1", enablejsapi: "1", hl: "ru", origin: location.origin, playsinline: "1", rel: "0", start: String(start) });
    frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
    frame.title = name;
    frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
    frame.allowFullscreen = true;
    // Без адреса сайта YouTube отказывается показывать ролик.
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.className = "size-full";
    place.current!.append(frame);

    const save = () => {
      const time = api?.getCurrentTime?.() ?? 0;
      // Пока ролик не начался, YouTube отвечает нулём. Он не должен стереть сохранённое место.
      if (time > 0) saveMark(id, code, time, api?.getDuration?.() ?? 0);
    };
    // Если управление не загрузилось, фильм всё равно играет, только место не запомнится.
    loadYouTubeApi().then(
      ({ Player }) => {
        if (!closed) api = new Player(frame, { events: { onStateChange: save, onError: () => setRefused(true) } });
      },
      () => {},
    );
    const timer = setInterval(save, SAVE_EVERY_MS);
    const onHide = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", save);
    return () => {
      closed = true;
      save();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", save);
      frame.remove();
    };
  }, [id, code, name, videoId, refused]);

  return (
    <main className="fixed inset-0 flex flex-col bg-bg">
      <header className="player-edges flex items-center gap-3 pt-[max(8px,env(safe-area-inset-top))] pb-2">
        <Link href={`/title/${slug}`} aria-label="Назад к описанию" className={`${iconButton} -ml-2.5`}>
          <ArrowLeft size={22} strokeWidth={1.75} aria-hidden />
        </Link>
        <div className="min-w-0 grow leading-snug">
          <h1 className="truncate font-semibold">{name}</h1>
          <p className="truncate text-caption text-text-2">
            {episode && `${episode.season} сезон, ${episode.number} серия. `}
            Видео: {videos[0].license}
          </p>
        </div>
        {next && (
          <Link href={`/watch/${slug}/${next.code}`} replace aria-label="Следующая серия" className={iconButton}>
            <SkipForward size={22} strokeWidth={1.75} aria-hidden />
          </Link>
        )}
      </header>
      {refused ? (
        <div className="px-gutter">
          <StateMessage
            tone="error"
            icon={TriangleAlert}
            title="YouTube не показал это видео"
            text="Студия могла закрыть показ в вашей стране или на других сайтах."
            action={
              <a href={videos[0].url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
                Открыть на YouTube
              </a>
            }
          />
        </div>
      ) : (
        <div ref={place} className="min-h-0 grow pb-[env(safe-area-inset-bottom)]" />
      )}
    </main>
  );
}
