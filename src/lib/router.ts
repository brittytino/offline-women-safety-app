import { useSyncExternalStore } from "react";

/** "#/app/help/assault" -> ["app", "help", "assault"]. Landing anchors like "#faq" -> []. */
const get = () => window.location.hash;
export const usePath = () => {
  const h = useSyncExternalStore((f) => {
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, get);
  return h.startsWith("#/") ? h.slice(2).split("/").filter(Boolean) : [];
};
export const go = (path: string) => { window.location.hash = `/${path}`; };
