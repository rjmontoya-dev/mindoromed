import Image from "next/image";
import { LOGO_SRC } from "./BrandLogo";

/*
 * Opening screen for the public site: the MMCC emblem is sealed with a gold ring, turns into
 * place, the hospital name opens beside it, then the emblem flies to the header logo while the
 * screen fades.
 *
 * - Shown once per browser session, on a full page load only. The head script in the root layout
 *   adds html.ld-on (see LOADER_GATE_SCRIPT), so client-side navigation never shows it.
 * - Never shown when html[data-motion="static"] (reduced motion, data saver, slow connection).
 * - Lifts once the page has loaded and the intro has played (about 2 s), at 5 s at the latest,
 *   or at once on any tap or key press, so it never stands between a visitor and Call ER.
 * - Plain inline script, not React: it runs as soon as the markup arrives, before the page's
 *   JavaScript. It only adds classes and styles (never removes the element), so hydration is safe.
 */

/** Appended to the root layout's head script, after the motion gate has set html[data-motion]. */
export const LOADER_GATE_SCRIPT =
  '(function(){try{var d=document.documentElement;if(d.getAttribute("data-motion")==="static"||/^\\/(admin|api)(\\/|$)/.test(location.pathname)||sessionStorage.getItem("mmcc-loader"))return;sessionStorage.setItem("mmcc-loader","1");d.classList.add("ld-on","ld-hold")}catch(e){}})();';

const LOADER_SCRIPT = `(function(){
var d=document.documentElement,el=document.getElementById("site-loader");
if(!el||!d.classList.contains("ld-on"))return;
var lifted=false,loaded=document.readyState==="complete",MIN=2100;
function lift(){
  if(lifted)return;lifted=true;
  var plate=el.querySelector(".ld-plate"),target=document.querySelector("[data-brand-logo]");
  if(plate&&target){
    var a=plate.getBoundingClientRect(),b=target.getBoundingClientRect();
    if(a.width&&b.width&&b.bottom>0&&b.top<innerHeight){
      plate.style.transform="translate("+(b.left+b.width/2-a.left-a.width/2)+"px,"+(b.top+b.height/2-a.top-a.height/2)+"px) scale("+(b.width/a.width)+")";
      el.classList.add("fly");
    }
  }
  el.classList.add("out");
  d.classList.remove("ld-hold");
  setTimeout(function(){el.classList.add("gone")},700);
  setTimeout(function(){el.hidden=true;d.classList.remove("ld-on")},950);
}
function attempt(){
  if(lifted||!loaded)return;
  var left=MIN-performance.now();
  if(left>0)setTimeout(lift,left);else lift();
}
addEventListener("load",function(){loaded=true;attempt()});
addEventListener("keydown",lift,{once:true});
el.addEventListener("pointerdown",lift);
setTimeout(lift,5000);
attempt();
})();`;

export function SiteLoader() {
  return (
    <div id="site-loader" className="ld" aria-hidden="true" suppressHydrationWarning>
      <div className="ld-bg" />
      <div className="ld-glow" />
      <div className="ld-lockup">
        <div className="ld-plate" suppressHydrationWarning>
          <svg className="ld-seal" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="48" pathLength={1} />
          </svg>
          <span className="ld-ring" />
          <span className="ld-disc">
            <Image src={LOGO_SRC} alt="" width={112} height={112} preload />
          </span>
        </div>
        <div className="ld-wm">
          <div className="ld-wm-in">
            <p className="ld-name">
              Mindoro Medical Center<span className="ld-dash">-</span>
              <span className="ld-city">Calapan</span>
            </p>
            <p className="ld-tag">Delivering Valued Care</p>
          </div>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: LOADER_SCRIPT }} />
    </div>
  );
}
