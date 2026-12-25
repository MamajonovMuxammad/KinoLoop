export type EpisodeRef = { season: number; number: number };

/** Серия в адресе и в сохранённом прогрессе: «s1e5». */
export const episodeCode = ({ season, number }: EpisodeRef) => `s${season}e${number}`;

export function parseEpisodeCode(code: string): EpisodeRef | null {
  const match = /^s([1-9]\d{0,5})e(0|[1-9]\d{0,5})$/.exec(code);
  return match && { season: Number(match[1]), number: Number(match[2]) };
}
