// The two looks of the app: "eu" (paper, ink, EU blue; the default) and "dev" (a dark developer-tool look).
// The choice lives in localStorage and on <html data-theme>; LOOK_SCRIPT applies it before first paint.
export type Look = "eu" | "dev";
export const LOOK_KEY = "eu-cop-look";
export const LOOK_EVENT = "eucop:look";
export const LOOK_SCRIPT = `try{if(localStorage.getItem("${LOOK_KEY}")==="dev")document.documentElement.dataset.theme="dev"}catch(e){}`;
