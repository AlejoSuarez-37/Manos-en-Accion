import { createElement, type ImgHTMLAttributes } from "react";

type NextImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string | { src: string };
  fill?: boolean;
  priority?: boolean;
  quality?: number;
  sizes?: string;
};

export default function NextImageMock({
  src,
  alt,
  fill,
  priority,
  quality,
  sizes,
  ...props
}: NextImageProps) {
  void fill;
  void priority;
  void quality;
  void sizes;

  return createElement("img", {
    ...props,
    src: typeof src === "string" ? src : src.src,
    alt: alt ?? "",
  });
}
