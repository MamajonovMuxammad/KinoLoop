"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Постер или кадр во весь родительский блок. Название всегда написано рядом, поэтому alt пустой.
 * Незагруженную картинку убираем: Safari рисует на её месте свой значок ошибки.
 */
export function RemoteImage({
  path,
  sizes,
  eager = false,
  className = "",
}: {
  path: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      src={path}
      alt=""
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      // Картинка могла не загрузиться раньше скриптов, тогда события об ошибке уже не будет.
      ref={(img) => {
        if (img?.complete && img.currentSrc && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
