import type { AnchorHTMLAttributes, ReactNode } from "react";

type NextLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string };
  children: ReactNode;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  passHref?: boolean;
  legacyBehavior?: boolean;
};

export default function NextLinkMock({
  href,
  children,
  prefetch,
  replace,
  scroll,
  shallow,
  passHref,
  legacyBehavior,
  ...props
}: NextLinkProps) {
  void prefetch;
  void replace;
  void scroll;
  void shallow;
  void passHref;
  void legacyBehavior;

  const resolvedHref = typeof href === "string" ? href : (href.pathname ?? "#");

  return (
    <a href={resolvedHref} {...props}>
      {children}
    </a>
  );
}
