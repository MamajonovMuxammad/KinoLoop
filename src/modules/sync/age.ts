type Certificate = { country: string; values: string[] };
type Age = { ageLabel: string | null; ageCountry: string | null; ageMin: number | null };

/** Чужие надписи переводим в число только для фильтра. На странице показываем их как есть. */
const SCALES: Record<string, (label: string) => number | undefined> = {
  RU: (label) => (/^\d{1,2}\+$/.test(label) ? parseInt(label, 10) : undefined),
  US: (label) =>
    ({
      G: 0, PG: 10, "PG-13": 13, R: 17, "NC-17": 18,
      "TV-Y": 0, "TV-Y7": 7, "TV-G": 0, "TV-PG": 10, "TV-14": 14, "TV-MA": 17,
    })[label],
  DE: (label) => (/^(0|6|12|16|18)$/.test(label) ? Number(label) : undefined),
  GB: (label) => ({ U: 0, PG: 8, "12": 12, "12A": 12, "15": 15, "18": 18, R18: 18 })[label],
};

/** Самая строгая надпись первой страны из списка, у которой она есть. */
export function pickAge(certificates: Certificate[]): Age {
  for (const [country, scale] of Object.entries(SCALES)) {
    const known = certificates
      .filter((item) => item.country === country)
      .flatMap((item) => item.values)
      .flatMap((label) => {
        const min = scale(label.trim());
        return min === undefined ? [] : [{ label: label.trim(), min }];
      })
      .sort((a, b) => b.min - a.min);
    if (known.length) return { ageLabel: known[0].label, ageCountry: country, ageMin: known[0].min };
  }
  return { ageLabel: null, ageCountry: null, ageMin: null };
}
