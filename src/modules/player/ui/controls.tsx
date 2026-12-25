"use client";

import {
  AudioLines, Captions, CaptionsOff, ListVideo, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, SkipForward, SlidersHorizontal,
  Volume1, Volume2, VolumeX,
} from "lucide-react";
import Link from "next/link";
import type { PlayableEpisode, Video, Watch } from "@/modules/video";
import { formatTime } from "../format-time";
import { SKIP } from "../keys";
import { EpisodeList } from "./episode-list";
import { IconButton, iconButton } from "./icon-button";
import { Choices, Menu } from "./menu";
import type { Media } from "./use-media";
import type { Source } from "./use-source";
import type { Subtitles } from "./use-subtitles";

export type Actions = {
  toggle: () => void;
  skip: (by: number) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  setRate: (rate: number) => void;
  fullscreen: () => void;
  /** null: браузер так не умеет. */
  pictureInPicture: (() => void) | null;
};

const rates = [0.5, 0.75, 1, 1.25, 1.5, 2].map((value) => ({ value, label: value === 1 ? "Обычная" : `${String(value).replace(".", ",")}×` }));

/** На телефоне в строке остаётся главное, остальное внутри настроек. */
export function Controls({
  watch, next, media, source, subtitles, actions, isFullscreen, onMenu,
}: {
  watch: Watch;
  next: PlayableEpisode | undefined;
  media: Media;
  source: Source;
  subtitles: Subtitles;
  actions: Actions;
  isFullscreen: boolean;
  onMenu: (open: boolean) => void;
}) {
  const VolumeIcon = media.muted || media.volume === 0 ? VolumeX : media.volume < 0.5 ? Volume1 : Volume2;
  const hasVoices = source.voices.length > 1 || source.tracks.length > 1;

  return (
    <div className="-mx-2.5 flex items-center gap-1 text-caption whitespace-nowrap tabular-nums max-[359px]:gap-0">
      <IconButton icon={media.paused ? Play : Pause} label={media.paused ? "Смотреть" : "Пауза"} hint="K" onClick={actions.toggle} />
      <IconButton icon={RotateCcw} label="Назад 10 секунд" hint="J" className="max-md:hidden" onClick={() => actions.skip(-SKIP)} />
      <IconButton icon={RotateCw} label="Вперёд 10 секунд" hint="L" className="max-md:hidden" onClick={() => actions.skip(SKIP)} />
      {next && (
        <Link href={`/watch/${watch.slug}/${next.code}`} replace aria-label="Следующая серия" title="Следующая серия (N)" className={iconButton}>
          <SkipForward size={22} strokeWidth={1.75} aria-hidden />
        </Link>
      )}
      <div className="flex items-center max-md:hidden">
        <IconButton icon={VolumeIcon} label={media.muted ? "Включить звук" : "Выключить звук"} hint="M" onClick={actions.mute} />
        <input
          type="range"
          aria-label="Громкость"
          min={0}
          max={1}
          step={0.05}
          value={media.muted ? 0 : media.volume}
          onChange={(event) => actions.setVolume(Number(event.target.value))}
          className="mr-3 h-11 w-20 cursor-pointer accent-text"
        />
      </div>
      <span className="ml-2">
        {formatTime(media.time)}
        <span className="text-white/78 max-[379px]:hidden"> / {formatTime(media.duration)}</span>
      </span>

      <span className="grow" />
      {watch.episode && (
        <Menu icon={ListVideo} label="Список серий" className="max-md:hidden" onOpenChange={onMenu}>
          <EpisodeList slug={watch.slug} titleId={watch.id} episodes={watch.episodes} current={watch.episode} />
        </Menu>
      )}
      {hasVoices && (
        <Menu icon={AudioLines} label="Озвучка" className="max-md:hidden" onOpenChange={onMenu}>
          <Voices source={source} />
        </Menu>
      )}
      {subtitles.names.length > 0 && (
        <Menu icon={subtitles.chosen ? Captions : CaptionsOff} label="Субтитры" hint="C" onOpenChange={onMenu}>
          <Choices
            title="Субтитры"
            options={[{ value: null, label: "Выключены" }, ...subtitles.names.map((name) => ({ value: name, label: name }))]}
            value={subtitles.chosen}
            onChange={subtitles.choose}
          />
        </Menu>
      )}
      <Menu icon={SlidersHorizontal} label="Качество и скорость" onOpenChange={onMenu}>
        {source.heights.length > 1 && (
          <Choices
            title="Качество"
            options={[
              { value: null, label: source.chosenHeight === null && source.playingHeight ? `Авто, ${source.playingHeight}p` : "Авто" },
              ...source.heights.map((height) => ({ value: height, label: `${height}p` })),
            ]}
            value={source.chosenHeight}
            onChange={source.setHeight}
          />
        )}
        <Choices title="Скорость" options={rates} value={media.rate} onChange={actions.setRate} />
        {hasVoices && <Voices source={source} className="md:hidden" />}
        <License video={source.current} />
      </Menu>
      {actions.pictureInPicture && (
        <IconButton icon={PictureInPicture2} label="Картинка в картинке" className="max-md:hidden" onClick={actions.pictureInPicture} />
      )}
      <IconButton
        icon={isFullscreen ? Minimize : Maximize}
        label={isFullscreen ? "Выйти из полного экрана" : "Во весь экран"}
        hint="F"
        onClick={actions.fullscreen}
      />
    </div>
  );
}

function Voices({ source, className }: { source: Source; className?: string }) {
  return (
    <>
      {source.voices.length > 1 && (
        <Choices
          title="Озвучка"
          options={source.voices.map((name) => ({ value: name, label: name }))}
          value={source.voice}
          onChange={source.setVoice}
          className={className}
        />
      )}
      {source.tracks.length > 1 && (
        <Choices
          title={source.voices.length > 1 ? "Звуковая дорожка" : "Озвучка"}
          options={source.tracks.map(({ id, name }) => ({ value: id, label: name }))}
          value={source.track}
          onChange={source.setTrack}
          className={className}
        />
      )}
    </>
  );
}

/** Имя автора и лицензия: этого требуют свободные лицензии. */
function License({ video }: { video: Video }) {
  return (
    <a
      href={video.licenseUrl}
      target="_blank"
      rel="noreferrer"
      className="mt-3 flex min-h-11 items-center rounded-frame px-3 text-caption text-text-2 underline underline-offset-4 hover:text-text focus-visible:-outline-offset-2"
    >
      Видео: {video.license}
    </a>
  );
}
