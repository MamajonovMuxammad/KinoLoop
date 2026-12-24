import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "О сайте",
  description: "Что такое KinoLoop, откуда здесь видео и данные о фильмах.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="max-w-[62ch]">
      <h1 className="text-page">О сайте</h1>
      <p className="mt-5">
        KinoLoop: каталог фильмов и сериалов, где можно найти, что посмотреть, и продолжить с того же места. Сайт
        бесплатный, рекламы на нём нет.
      </p>

      <h2 className="mt-16 text-section">Видео</h2>
      <p className="mt-3">
        Показываем только то, на что есть разрешение: открытые лицензии, общественное достояние и официальные каналы.
        Поэтому у многих фильмов есть описание и трейлер, но нет самого видео. Трейлеры открываются в плеере YouTube.
      </p>

      <h2 className="mt-16 text-section">Данные о фильмах</h2>
      <p className="mt-3">Описания, оценки, постеры и кадры предоставляет TMDB.</p>
      {/* Логотип и текст обязательны по условиям TMDB, менять их нельзя. */}
      <Image src="/tmdb.svg" alt="TMDB" width={83} height={60} unoptimized className="mt-5" />
      <p lang="en" className="mt-5 text-caption text-text-2">
        This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
      </p>
      <p className="mt-2 text-caption text-text-2">
        Сайт использует TMDB и его API, но не одобрен, не сертифицирован и никак иначе не подтверждён TMDB.
      </p>
    </div>
  );
}
