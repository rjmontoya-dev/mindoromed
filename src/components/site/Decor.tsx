/* Background decoration shared by every public page. Always aria-hidden and never interactive.
   Both sit at -z-10, so the host must be a stacking context (`isolate`, `grain` or `navy-band`). */

const CROSS_PLACE = {
  right: "h-28 lg:w-[45%]",
  narrow: "h-28 lg:w-[26%]",
  left: "h-28 lg:left-0 lg:right-auto lg:w-[40%] lg:-scale-x-100",
  /* Inside a padded panel: one row on phones, where the heading starts higher. */
  panel: "h-14 lg:w-[45%]",
};

/**
 * Cross pattern for page banners: outlined medical crosses that fade toward the copy. Put it on the
 * media side ("narrow" when the copy runs wide), so no text sits on the crosses.
 * Below 1024px the banner is one column, so only a row or two shows, in the top right corner.
 */
export function CrossPattern({ place = "right" }: { place?: keyof typeof CROSS_PLACE }) {
  return <span aria-hidden="true" className={`pegboard right-0 top-0 -z-10 w-2/5 lg:h-full ${CROSS_PLACE[place]}`} />;
}

/**
 * Dot grid for light sections: two soft patches on opposite edges, clipped to the host. The top-left
 * corner is always left clear, because that is where every section heading starts.
 * - "a": top right and bottom left.
 * - "b": middle left and bottom right. Alternate the two between neighbouring sections.
 */
export function DotField({ layout = "a" }: { layout?: "a" | "b" }) {
  const patch = "dot-field absolute h-72 w-72 md:h-[30rem] md:w-[30rem]";
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
      <span className={`${patch} -right-32 md:-right-40 ${layout === "a" ? "-top-32 md:-top-44" : "-bottom-28 md:-bottom-40"}`} />
      <span className={`${patch} -left-36 md:-left-48 ${layout === "a" ? "-bottom-28 md:-bottom-40" : "top-1/2 -translate-y-1/2"}`} />
    </span>
  );
}
