"use client";

import { useState } from "react";

interface ItemImageProps {
  src: string | null;
  seed: string;
  alt?: string;
  className?: string;
  width?: number;
  height?: number;
}

/**
 * Always shows a real photo: the item's image when set, otherwise a
 * deterministic Picsum photo. If the primary image fails to load it falls
 * back to Picsum as well, so a broken URL never leaves an empty frame.
 */
export function ItemImage({
  src,
  seed,
  alt = "",
  className = "",
  width = 600,
  height = 400,
}: ItemImageProps) {
  const fallback = `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;
  const [current, setCurrent] = useState(src ?? fallback);

  return (
    // Item photos come from arbitrary user URLs, so next/image is not used.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={current}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => {
        if (current !== fallback) setCurrent(fallback);
      }}
    />
  );
}
