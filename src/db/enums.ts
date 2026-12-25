// Отдельно от схемы, чтобы списки можно было брать в браузерный код без Drizzle.
export const titleKinds = ["movie", "tv"] as const;
export const creditRoles = ["actor", "director", "creator"] as const;
export const videoKinds = ["hls", "mp4", "youtube"] as const;
export const syncModes = ["full", "refresh"] as const;

export type TitleKind = (typeof titleKinds)[number];
export type VideoKind = (typeof videoKinds)[number];
export type CreditRole = (typeof creditRoles)[number];
