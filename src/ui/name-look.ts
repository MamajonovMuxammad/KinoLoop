/** Крупное название фильма. Длинное набираем мельче: в базе есть на 228 знаков. */
export const nameLook = (name: string) => `wrap-break-word ${name.length > 40 ? "text-page" : "text-title"}`;
