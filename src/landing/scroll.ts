/** Scroll-driven motion without a library. Each function returns its own clean-up. */
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function onFrame(f: () => void) {
  let raf = 0;
  const kick = () => { raf ||= requestAnimationFrame(() => { raf = 0; f(); }); };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  kick();
  return () => { cancelAnimationFrame(raf); removeEventListener("scroll", kick); removeEventListener("resize", kick); };
}

/** 0 when the tall element's top meets the top of the screen, 1 when its bottom meets the bottom. */
export const through = (el: HTMLElement, f: (p: number, seen: boolean) => void) => onFrame(() => {
  const r = el.getBoundingClientRect();
  f(clamp(-r.top / Math.max(1, r.height - innerHeight)), r.bottom > 0 && r.top < innerHeight);
});

/** 0 as the element enters from below, 1 as it leaves at the top, eased a little behind the scroll. */
export function across(els: HTMLElement[], f: (el: HTMLElement, p: number, i: number) => void) {
  const now = els.map(() => -1);
  let raf = 0;
  const step = () => {
    raf = 0;
    let moving = false;
    els.forEach((el, i) => {
      const r = el.getBoundingClientRect(), want = clamp((innerHeight - r.top) / (innerHeight + r.height));
      if (now[i] < 0) now[i] = want;
      now[i] += (want - now[i]) * 0.14;
      if (Math.abs(want - now[i]) > 0.0005) moving = true;
      f(el, now[i], i);
    });
    if (moving) raf ||= requestAnimationFrame(step);
  };
  const off = onFrame(() => { raf ||= requestAnimationFrame(step); });
  return () => { off(); cancelAnimationFrame(raf); };
}

/** Plays once when the element comes into view. Children of [data-rise] follow one another. */
export function rise(root: HTMLElement) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    [...e.target.children].forEach((c, i) => c.animate(
      [{ opacity: 0, transform: "translateY(38px)" }, { opacity: 1, transform: "none" }],
      { duration: 700, delay: i * 85, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }));
  }), { rootMargin: "0px 0px -18% 0px" });
  root.querySelectorAll("[data-rise]").forEach((el) => io.observe(el));
  return () => io.disconnect();
}
