import { describe, expect, it } from "vitest";
import { nextStep, percent, readProgress, resumeAt, withMark, type Progress } from "./progress";

const mark = (position: number, duration = 100, at = 1) => ({ position, duration, at, watched: position / duration >= 0.9 });

describe("запись места", () => {
  it("просмотрено от 90%", () => {
    const at = (position: number) => withMark({}, 7, null, position, 1000, 5)["7"].film;
    expect(at(899)).toEqual({ position: 899, duration: 1000, at: 5, watched: false });
    expect(at(900).watched).toBe(true);
  });

  it("серии хранятся отдельно и не мешают друг другу", () => {
    const first = withMark({}, 7, "s1e1", 30, 100, 1);
    const second = withMark(first, 7, "s1e2", 40, 100, 2);
    expect(Object.keys(second["7"])).toEqual(["s1e1", "s1e2"]);
    expect(first["7"].s1e2, "старая запись не изменилась").toBeUndefined();
  });

  it("неизвестную длину и нечисловое место не записывает", () => {
    for (const [position, duration] of [[10, NaN], [10, Infinity], [10, 0], [NaN, 100], [-1, 100]]) {
      expect(withMark({}, 7, null, position, duration, 1)).toEqual({});
    }
  });
});

describe("чтение из браузера", () => {
  it("чужое и испорченное отбрасывает, хорошее оставляет", () => {
    const good = { "7": { film: mark(50) } };
    expect(readProgress(JSON.stringify(good))).toEqual(good);
    for (const broken of [null, "", "{", "null", "[]", "5", '{"7":null}', '{"7":{"film":{"position":"50"}}}']) {
      expect(readProgress(broken), String(broken)).toEqual({});
    }
    expect(readProgress(JSON.stringify({ ...good, "8": { film: { position: 1 } } }))).toEqual(good);
  });
});

it("с какого места начинать", () => {
  expect(resumeAt(undefined)).toBe(0);
  expect(resumeAt(mark(9.9))).toBe(0);
  expect(resumeAt(mark(42))).toBe(42);
  expect(resumeAt(mark(95)), "досмотренное сначала").toBe(0);
});

it("доля для полоски", () => {
  expect(percent(undefined)).toBe(0);
  expect(percent(mark(5))).toBe(0);
  expect(percent(mark(42))).toBe(42);
  expect(percent(mark(95))).toBe(100);
});

describe("главная кнопка", () => {
  const step = (saved: Progress[string] | undefined, episodes: string[] = []) => nextStep(saved, episodes);

  it("фильм", () => {
    expect(step(undefined)).toEqual({ label: "Смотреть", episode: null });
    expect(step({ film: mark(5) })).toEqual({ label: "Смотреть", episode: null });
    expect(step({ film: mark(2530, 6000) })).toEqual({ label: "Продолжить с 42:10", episode: null });
    expect(step({ film: mark(95) })).toEqual({ label: "Смотреть снова", episode: null });
  });

  it("сериал", () => {
    const episodes = ["s1e1", "s1e2", "s2e5"];
    expect(step(undefined, episodes)).toEqual({ label: "Смотреть", episode: "s1e1" });
    expect(step({ s1e1: mark(95), s1e2: mark(50, 100, 3) }, episodes)).toEqual({ label: "Продолжить: 1 сезон, 2 серия", episode: "s1e2" });
    expect(step({ s1e2: mark(95, 100, 3), s1e1: mark(20, 100, 1) }, episodes), "досмотрел серию, дальше следующая").toEqual({
      label: "Продолжить: 2 сезон, 5 серия", episode: "s2e5",
    });
    expect(step({ s2e5: mark(95) }, episodes)).toEqual({ label: "Смотреть снова", episode: "s1e1" });
  });

  it("начатую серию убрали с сайта: предлагает последнюю из оставшихся", () => {
    expect(step({ s1e7: mark(50, 100, 9), s1e2: mark(50, 100, 3) }, ["s1e1", "s1e2"])).toMatchObject({ episode: "s1e2" });
    expect(step({ s1e7: mark(50) }, ["s1e1"])).toEqual({ label: "Смотреть", episode: "s1e1" });
  });
});
