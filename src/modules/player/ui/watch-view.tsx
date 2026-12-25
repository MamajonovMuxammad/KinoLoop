import { Film } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db/client";
import { getWatch, parseEpisodeCode, youtubeId } from "@/modules/video";
import { ButtonLink } from "@/ui/button";
import { StateMessage } from "@/ui/state-message";
import { Player } from "./player";
import { YouTubePlayer } from "./youtube-player";

type Params = Promise<{ slug: string; episode?: string }>;

/** Один запрос на страницу: он нужен и ей, и заголовку вкладки. */
const load = cache((slug: string, code: string | undefined) => {
  const ref = code === undefined ? null : parseEpisodeCode(code);
  return code !== undefined && !ref ? null : getWatch(getDb(), slug, ref);
});

export async function watchMetadata(params: Params): Promise<Metadata> {
  const { slug, episode: code } = await params;
  // Если база молчит, об этом скажет сама страница.
  const watch = await Promise.resolve(load(slug, code)).catch(() => undefined);
  if (watch === undefined) return {};
  if (!watch) return { title: "Страница не найдена" };
  const { name, episode } = watch;
  return {
    title: episode ? `${name}: ${episode.season} сезон, ${episode.number} серия` : name,
    alternates: { canonical: `/title/${slug}` },
    robots: { index: false },
  };
}

export async function WatchView({ params }: { params: Params }) {
  const { slug, episode: code } = await params;
  const watch = await load(slug, code);
  if (!watch) notFound();
  if (watch.kind === "tv" && !watch.episode && watch.episodes.length) redirect(`/watch/${slug}/${watch.episodes[0].code}`);

  const [first] = watch.videos;
  if (!first) {
    return (
      <main className="px-gutter">
        <StateMessage
          heading="h1"
          icon={Film}
          title="Видео пока нет"
          text={`Мы показываем только то, на что есть права. Для «${watch.name}» такого видео ещё нет.`}
          action={<ButtonLink href={`/title/${slug}`}>К описанию</ButtonLink>}
        />
      </main>
    );
  }
  const videoId = first.kind === "youtube" && youtubeId(first.url);
  if (videoId) return <YouTubePlayer watch={watch} videoId={videoId} />;
  return <Player watch={{ ...watch, videos: watch.videos.filter((video) => video.kind !== "youtube") }} />;
}
