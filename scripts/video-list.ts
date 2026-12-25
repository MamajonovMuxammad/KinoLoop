import type { VideoInput } from "@/modules/video";

type VideoFile = VideoInput["sources"][number];

/*
 * Все видео сайта. Права у каждого проверены вручную, источники записаны в context/06-sources.md.
 * Новое видео: сначала найти основание для показа, потом добавить сюда строку и запустить npm run videos.
 */

const BLENDER = "https://video.blender.org/object-storage/web_videos";
const COMMONS = "https://upload.wikimedia.org/wikipedia/commons/transcoded";

/** Файлы одного фильма. files: высота кадра и адрес. */
const film = (tmdbId: number, files: [height: number, url: string][], rights: Omit<VideoFile, "kind" | "url" | "height">): VideoInput => ({
  kind: "movie", tmdbId, sources: files.map(([height, url]) => ({ kind: "mp4", height, url, ...rights })),
});

/** У широких фильмов 1080p на самом деле ниже: 818 или 800 строк. Подписываем привычно. */
const blender = (id: string, sizes: [height: number, suffix: number][]) =>
  sizes.map(([height, suffix]): [number, string] => [height, `${BLENDER}/${id}-${suffix}.mp4`]);

const commons = (folder: string, name: string, heights: number[]) => {
  const file = encodeURIComponent(name).replaceAll("(", "%28").replaceAll(")", "%29");
  return heights.map((height): [number, string] => [height, `${COMMONS}/${folder}/${file}/${file}.${height}p.vp9.webm`]);
};

/** Официальный канал киностудии. Показывает только плеер YouTube. */
const mosfilm = (tmdbId: number, videoId: string): VideoInput => ({
  kind: "movie", tmdbId,
  sources: [{
    kind: "youtube", url: `https://www.youtube.com/watch?v=${videoId}`,
    license: "официальный канал «Мосфильма» на YouTube", licenseUrl: "https://www.youtube.com/@MosfilmRuOfficial",
  }],
});

export const legalVideos: VideoInput[] = [
  // Sintel
  film(45745, blender("0eb052d0-fd51-43e6-aa33-ecdbf77a5d40", [[1080, 818], [720, 720], [480, 480]]), {
    license: "© Blender Foundation, durian.blender.org, CC BY 3.0", licenseUrl: "https://durian.blender.org/sharing/",
  }),
  // Big Buck Bunny
  film(10378, blender("bf1f3fb5-b119-4f9f-9930-8e20e892b898", [[720, 720], [480, 480], [360, 360]]), {
    license: "© 2008 Blender Foundation, www.bigbuckbunny.org, CC BY 3.0", licenseUrl: "https://peach.blender.org/about/",
  }),
  // Tears of Steel
  film(133701, blender("8533ea43-4271-4a57-9694-e9d0b35e1aa1", [[1080, 800], [720, 720], [480, 480]]), {
    license: "© Blender Foundation, mango.blender.org, CC BY 3.0", licenseUrl: "https://mango.blender.org/sharing/",
    subtitles: [
      { lang: "ru", label: "Русские", url: "/subtitles/tears-of-steel.ru.vtt" },
      { lang: "en", label: "Английские", url: "/subtitles/tears-of-steel.en.vtt" },
    ],
  }),
  // Elephants Dream
  film(9761, blender("cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5", [[720, 720], [480, 480], [360, 360]]), {
    license: "© 2006 Blender Foundation, Netherlands Media Art Institute, www.elephantsdream.org, CC BY 2.5",
    licenseUrl: "https://creativecommons.org/licenses/by/2.5/",
  }),
  // Cosmos Laundromat
  film(358332, blender("f507dfdc-e73e-45a4-9778-d758cbe1ce96", [[1080, 804], [720, 720], [480, 480]]), {
    license: "© Blender Foundation, studio.blender.org, CC BY 4.0", licenseUrl: "https://studio.blender.org/terms-and-conditions/",
  }),
  // Le Voyage dans la Lune, 1902
  film(775, commons("6/6d", "Le_Voyage_dans_la_Lune_(1902).webm", [1080, 480, 240]), {
    license: "общественное достояние, Викисклад", licenseUrl: "https://commons.wikimedia.org/wiki/File:Le_Voyage_dans_la_Lune_(1902).webm",
  }),
  // Nosferatu, 1922
  film(653, commons("0/02", "Nosferatu_(1922,_English_titles_1947).webm", [480, 240]), {
    license: "общественное достояние, Викисклад. Титры на английском",
    licenseUrl: "https://commons.wikimedia.org/wiki/File:Nosferatu_(1922,_English_titles_1947).webm",
  }),
  mosfilm(593, "A-Wr3eyEoLo"), // Солярис
  mosfilm(1396, "2ieiLy_HrHA"), // Зеркало
  mosfilm(25237, "UkkJZweYaLI"), // Иди и смотри
  mosfilm(20875, "7ICl3sPny94"), // Операция «Ы»
  mosfilm(20878, "0f1LxDfNpv0"), // Кавказская пленница
  mosfilm(20871, "8tJPKSz6Gaw"), // Джентльмены удачи
  mosfilm(20874, "EYHv8eJrW2Y"), // Кин-дза-дза!
];

const testEpisode = (number: number, source: Pick<VideoFile, "kind" | "url" | "license" | "licenseUrl" | "intro">): VideoInput => ({
  kind: "tv", tmdbId: 1396, episode: { season: 1, number }, sources: [{ ...source, isTest: true }],
});

/** Чтобы проверить сериалы, пока для них нет прав. На сайте видна пометка «Тестовое видео». */
export const testVideos: VideoInput[] = [
  testEpisode(1, {
    kind: "hls", url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8", intro: [5, 30],
    license: "© 2008 Blender Foundation, www.bigbuckbunny.org, CC BY 3.0", licenseUrl: "https://peach.blender.org/about/",
  }),
  testEpisode(2, {
    kind: "hls", url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
    license: "© Blender Foundation, mango.blender.org, CC BY 3.0", licenseUrl: "https://mango.blender.org/sharing/",
  }),
  testEpisode(3, {
    kind: "mp4", url: "https://media.w3.org/2010/05/sintel/trailer.mp4",
    license: "© Blender Foundation, durian.blender.org, CC BY 3.0", licenseUrl: "https://durian.blender.org/sharing/",
  }),
];
