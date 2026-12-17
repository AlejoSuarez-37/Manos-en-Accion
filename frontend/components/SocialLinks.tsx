"use client";

import { useEffect, useState } from "react";
import {
  getSocialLinks,
  type PublicSocialLink,
} from "@/lib/social-links";
import SocialIcon from "./SocialIcon";

export default function SocialLinks() {
  const [links, setLinks] = useState<PublicSocialLink[]>([]);

  useEffect(() => {
    let cancelled = false;

    getSocialLinks()
      .then((data) => {
        if (!cancelled) setLinks(data);
      })
      .catch(() => {
        if (!cancelled) setLinks([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (links.length === 0) return null;

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
        Seguinos
      </p>
      <ul className="mt-2 flex flex-wrap items-center gap-2">
        {links.map((link) => (
          <li key={link.id}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={link.name}
              title={link.name}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-blue"
            >
              <SocialIcon icon={link.icon} className="h-4 w-4" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
