import type { TitleInput } from "@/modules/catalog";

/**
 * Временные записи с настоящими номерами TMDB, тексты написаны для проекта.
 * Нужны для тестов и для запуска без ключа. Импорт обновит эти же записи.
 */
const genres = {
  action: { id: 28, slug: "boevik", name: "Боевик" },
  adventure: { id: 12, slug: "priklyucheniya", name: "Приключения" },
  cartoon: { id: 16, slug: "multfilm", name: "Мультфильм" },
  comedy: { id: 35, slug: "komediya", name: "Комедия" },
  crime: { id: 80, slug: "kriminal", name: "Криминал" },
  drama: { id: 18, slug: "drama", name: "Драма" },
  fantasy: { id: 14, slug: "fentezi", name: "Фэнтези" },
  horror: { id: 27, slug: "uzhasy", name: "Ужасы" },
  mystery: { id: 9648, slug: "detektiv", name: "Детектив" },
  scifi: { id: 878, slug: "fantastika", name: "Фантастика" },
  thriller: { id: 53, slug: "triller", name: "Триллер" },
};
const countries = {
  DE: "Германия", FR: "Франция", GB: "Великобритания", KR: "Республика Корея", NL: "Нидерланды", SU: "СССР", US: "Соединенные Штаты",
};

type Short = {
  id: number; name: string; original: string; year: number; about: string;
  genres: (keyof typeof genres)[]; country: keyof typeof countries; age?: number; minutes: number; episodes?: number[];
};

const movies: Short[] = [
  { id: 653, name: "Носферату. Симфония ужаса", original: "Nosferatu, eine Symphonie des Grauens", year: 1922, about: "Молодой агент едет в далёкий замок и слишком поздно понимает, кому продаёт дом.", genres: ["horror"], country: "DE", age: 12, minutes: 95 },
  { id: 19, name: "Метрополис", original: "Metropolis", year: 1927, about: "Город будущего держится на рабочих под землёй, пока сын правителя не спускается к ним.", genres: ["drama", "scifi"], country: "DE", age: 12, minutes: 149 },
  { id: 775, name: "Путешествие на Луну", original: "Le Voyage dans la Lune", year: 1902, about: "Учёные строят пушку и отправляются на Луну в снаряде.", genres: ["adventure", "scifi"], country: "FR", age: 0, minutes: 15 },
  { id: 10331, name: "Ночь живых мертвецов", original: "Night of the Living Dead", year: 1968, about: "Незнакомцы запираются в доме, вокруг которого собираются ожившие мертвецы.", genres: ["horror", "thriller"], country: "US", age: 18, minutes: 96 },
  { id: 234, name: "Кабинет доктора Калигари", original: "Das Cabinet des Dr. Caligari", year: 1920, about: "На ярмарку приезжает доктор со спящим предсказателем, и в городе начинаются убийства.", genres: ["horror", "mystery"], country: "DE", age: 12, minutes: 77 },
  { id: 961, name: "Генерал", original: "The General", year: 1926, about: "Машинист в одиночку бросается в погоню за угнанным паровозом.", genres: ["action", "adventure", "comedy"], country: "US", age: 0, minutes: 79 },
  { id: 593, name: "Солярис", original: "Солярис", year: 1972, about: "Психолог прилетает на станцию у планеты, которая возвращает людям их прошлое.", genres: ["drama", "scifi"], country: "SU", age: 12, minutes: 167 },
  { id: 1398, name: "Сталкер", original: "Сталкер", year: 1979, about: "Проводник ведёт Писателя и Профессора через Зону к комнате, где сбываются желания.", genres: ["drama", "scifi"], country: "SU", age: 12, minutes: 162 },
  { id: 550, name: "Бойцовский клуб", original: "Fight Club", year: 1999, about: "Офисный служащий с бессонницей знакомится с торговцем мылом, и его жизнь выходит из-под контроля.", genres: ["drama"], country: "US", age: 18, minutes: 139 },
  { id: 10378, name: "Большой Бак Банни", original: "Big Buck Bunny", year: 2008, about: "Добродушный кролик придумывает, как проучить трёх лесных хулиганов.", genres: ["cartoon", "comedy"], country: "NL", age: 0, minutes: 10 },
  { id: 45745, name: "Синтел", original: "Sintel", year: 2010, about: "Девушка ищет по всему свету дракончика, которого когда-то выходила.", genres: ["cartoon", "fantasy"], country: "NL", age: 12, minutes: 15 },
  { id: 133701, name: "Слёзы стали", original: "Tears of Steel", year: 2012, about: "Учёные в Амстердаме пытаются исправить прошлое, чтобы остановить роботов.", genres: ["scifi", "action"], country: "NL", age: 12, minutes: 12 },
];

const shows: Short[] = [
  { id: 1396, name: "Во все тяжкие", original: "Breaking Bad", year: 2008, about: "Учитель химии узнаёт о болезни и решает обеспечить семью незаконным способом.", genres: ["drama", "crime"], country: "US", age: 18, minutes: 47, episodes: [7, 13, 13, 13, 16] },
  { id: 19885, name: "Шерлок", original: "Sherlock", year: 2010, about: "Знаменитый сыщик раскрывает преступления в современном Лондоне.", genres: ["crime", "drama", "mystery"], country: "GB", age: 16, minutes: 90, episodes: [3, 3, 3, 3] },
  { id: 87108, name: "Чернобыль", original: "Chernobyl", year: 2019, about: "Инженеры, пожарные и учёные борются с последствиями аварии на станции.", genres: ["drama"], country: "US", age: 18, minutes: 65, episodes: [5] },
  { id: 1399, name: "Игра престолов", original: "Game of Thrones", year: 2011, about: "Знатные семьи сражаются за трон, пока с севера приближается общая угроза.", genres: ["drama", "fantasy", "action", "adventure"], country: "US", age: 18, minutes: 57, episodes: [10, 10, 10, 10, 10, 10, 7, 6] },
  { id: 66732, name: "Очень странные дела", original: "Stranger Things", year: 2016, about: "В маленьком городе пропадает мальчик, а его друзья встречают необычную девочку.", genres: ["scifi", "fantasy", "mystery", "drama"], country: "US", age: 16, minutes: 55, episodes: [8, 9, 8, 9, 8] },
  { id: 93405, name: "Игра в кальмара", original: "오징어 게임", year: 2021, about: "Люди в долгах соглашаются на детские игры, где проигравший теряет жизнь.", genres: ["drama", "thriller", "action"], country: "KR", age: 18, minutes: 55, episodes: [9, 7, 6] },
];

const toTitle = (kind: TitleInput["kind"], count: number) => (item: Short, index: number): TitleInput => ({
  kind, tmdbId: item.id, name: item.name, originalName: item.original, overview: item.about,
  releaseDate: null, year: item.year, minutes: item.minutes, ongoing: false,
  ageLabel: item.age === undefined ? null : `${item.age}+`, ageCountry: item.age === undefined ? null : "RU", ageMin: item.age ?? null,
  rating: null, votes: 0, popularity: count - index, posterPath: null, backdropPath: null, stills: [], trailerKey: null,
  similarTmdbIds: [], collection: null, genres: item.genres.map((key) => genres[key]),
  countries: [{ code: item.country, name: countries[item.country] }], credits: [],
  seasons: (item.episodes ?? []).map((length, i) => ({
    number: i + 1, name: `Сезон ${i + 1}`, airDate: null, posterPath: null,
    episodes: Array.from({ length }, (_, n) => ({ number: n + 1, name: null, overview: null, airDate: null, minutes: item.minutes, stillPath: null })),
  })),
});

export const demoTitles: TitleInput[] = [...movies.map(toTitle("movie", movies.length)), ...shows.map(toTitle("tv", shows.length))];
