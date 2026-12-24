"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Картинка с сервера TMDB во весь родительский блок. Название обычно написано рядом, поэтому alt пустой.
 * Незагруженную картинку убираем: Safari рисует на её месте свой значок ошибки.
 */
export function RemoteImage({
  path,
  sizes,
  alt = "",
  eager = false,
  important = false,
  className = "",
}: {
  path: string;
  sizes: string;
  alt?: string;
  eager?: boolean;
  /** Главная картинка экрана, загружается первой. */
  important?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      src={path}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager || important ? "eager" : "lazy"}
      fetchPriority={important ? "high" : undefined}
      // Картинка могла не загрузиться раньше скриптов, тогда события об ошибке уже не будет.
      ref={(img) => {
        if (img?.complete && img.currentSrc && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
