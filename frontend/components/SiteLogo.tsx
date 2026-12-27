"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { DEFAULT_SITE_LOGO, getSiteLogo } from "@/lib/site-logo";

interface SiteLogoProps {
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
}

export default function SiteLogo({
  alt,
  width,
  height,
  className,
  priority = false,
}: SiteLogoProps) {
  const [src, setSrc] = useState(DEFAULT_SITE_LOGO);

  useEffect(() => {
    let cancelled = false;

    getSiteLogo()
      .then((data) => {
        if (!cancelled && data.imageUrl) {
          setSrc(data.imageUrl);
        }
      })
      .catch(() => {
        if (!cancelled) setSrc(DEFAULT_SITE_LOGO);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      className={className ? `${className} bg-white` : "bg-white"}
      onError={() => {
        if (src !== DEFAULT_SITE_LOGO) {
          setSrc(DEFAULT_SITE_LOGO);
        }
      }}
    />
  );
}
