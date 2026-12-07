import { ICONS } from "./icon-data.js";
/* Same SVG markup the pre-React icon() helper produced. */
export function Icon({ n, c }) {
  return <svg className={`${c || "i"} i-${n}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: ICONS[n] || "" }} />;
}
