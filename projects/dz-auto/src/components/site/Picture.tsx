/**
 * Photo responsive AVIF + WebP depuis /public/visuals (variantes `${name}-${w}.avif|webp`).
 * Aucune donnée inventée : ces photos sont des illustrations (Pexels), légendées comme telles là où elles sont visibles.
 */
export function Picture({
  name,
  widths,
  sizes,
  alt,
  width,
  height,
  className,
  imgClassName,
  priority = false,
  mobile,
  ...img
}: {
  name: string;
  widths: number[];
  sizes: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  /** Recadrage dédié aux petits écrans : `${mobile.name}-${w}` */
  mobile?: { name: string; widths: number[] };
} & Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "sizes" | "alt" | "width" | "height" | "className">) {
  const set = (n: string, ws: number[], ext: string) => ws.map((w) => `/visuals/${n}-${w}.${ext} ${w}w`).join(", ");
  const largest = widths[widths.length - 1];
  return (
    <picture className={className}>
      {mobile ? (
        <>
          <source media="(max-width: 760px)" type="image/avif" srcSet={set(mobile.name, mobile.widths, "avif")} sizes="100vw" />
          <source media="(max-width: 760px)" type="image/webp" srcSet={set(mobile.name, mobile.widths, "webp")} sizes="100vw" />
        </>
      ) : null}
      <source type="image/avif" srcSet={set(name, widths, "avif")} sizes={sizes} />
      <img
        className={imgClassName}
        src={`/visuals/${name}-${largest}.webp`}
        srcSet={set(name, widths, "webp")}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? undefined : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        {...img}
      />
    </picture>
  );
}
