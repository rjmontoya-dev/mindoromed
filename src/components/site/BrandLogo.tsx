import Image from "next/image";

/** The hospital's real emblem (same artwork as its Facebook profile picture). */
export const LOGO_SRC = "/brand/mmcc-logo.webp";
export const LOGO_ALT = "Mindoro Medical Center-Calapan logo";

type Props = {
  /** Rendered size in px (the white plate, or the image itself when `plate` is false). */
  size?: number;
  className?: string;
  /**
   * Alt text. Leave it out next to the visible hospital name (the logo is then
   * decorative, alt=""). Pass `standalone` instead to get the default name.
   */
  alt?: string;
  /** Not next to the visible name: the image gets "Mindoro Medical Center-Calapan logo". */
  standalone?: boolean;
  /**
   * The artwork has a white background, so by default it sits on a round white
   * plate. That reads as a clean badge on navy bands and in dark mode, and is
   * invisible on white surfaces.
   */
  plate?: boolean;
  /** Marks the header logo, where the opening screen (SiteLoader) lands the emblem. */
  loaderTarget?: boolean;
};

export function BrandLogo({ size = 44, className = "", alt, standalone = false, plate = true, loaderTarget = false }: Props) {
  const text = alt ?? (standalone ? LOGO_ALT : "");
  if (!plate) {
    return <Image src={LOGO_SRC} alt={text} width={size} height={size} className={`shrink-0 object-contain ${className}`} />;
  }
  // The emblem's petal tips stay inside the circle at 86% of the plate.
  const inner = Math.round(size * 0.86);
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-white ${className}`} style={{ width: size, height: size }} data-brand-logo={loaderTarget ? "" : undefined}>
      <Image src={LOGO_SRC} alt={text} width={inner} height={inner} className="h-[86%] w-[86%] rounded-full object-contain" />
    </span>
  );
}
