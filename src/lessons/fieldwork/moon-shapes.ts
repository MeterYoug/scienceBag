import { plates } from "./materials";

export const shapes: Record<string, string> = {crescent:"弯月",half:"半月",gibbous:"大半个圆",full:"圆月",waning:"另一侧亮的半月",cloud:"这次没看见"};
const silhouettes: Record<string, string> = {
  crescent:"M50 0 A50 50 0 0 1 50 100 A32 50 0 0 0 50 0Z",
  half:"M50 0 A50 50 0 0 1 50 100Z",
  full:"M50 0 A50 50 0 1 1 50 100 A50 50 0 1 1 50 0Z",
  waning:"M50 0 A50 50 0 0 0 50 100Z"
};
// Each stamp can appear several times on one page. Its clipping path stays local to that stamp.
let serial=0;
export function moonStamp(shape: string): string {
  const clip="moon-cut-"+(++serial);
  return `<svg class="moon-stamp" role="img" aria-label="${shapes[shape]}" viewBox="-12 -12 124 124"><defs><clipPath id="${clip}"><path d="${silhouettes[shape]}"/></clipPath></defs><g clip-path="url(#${clip})"><rect width="100" height="100" fill="#e7e4c7"/><image href="${plates}moon.webp" x="-19.5" y="-15.6" width="140" height="140"/></g></svg>`;
}
export function moonButton(shape: string, label: string, key=shape, selected=false): string {
  return `<button type="button" class="field-tile moon-tile" data-choice="${key}" aria-pressed="${selected}">${moonStamp(shape)}<span class="field-caption">${label}</span></button>`;
}
