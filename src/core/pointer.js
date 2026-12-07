import { journey } from "./store";

// Normalised pointer (-1…1). Mouse on desktop; on touch, a gentle drag offset
// that eases back to centre. Writes into the shared store only.
export function attachPointer() {
  const onMove = (e) => {
    if (e.pointerType === "touch") return;
    journey.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    journey.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  let startX = 0;
  let startY = 0;
  const onTouchStart = (e) => {
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
  };
  const onTouchMove = (e) => {
    const t = e.touches[0];
    journey.pointer.x = Math.max(-1, Math.min(1, ((t.clientX - startX) / window.innerWidth) * 1.5));
    journey.pointer.y = Math.max(-1, Math.min(1, -((t.clientY - startY) / window.innerHeight) * 0.6));
  };
  const onTouchEnd = () => {
    journey.pointer.x = 0;
    journey.pointer.y = 0;
  };
  const onLeave = () => {
    journey.pointer.x = 0;
    journey.pointer.y = 0;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("touchend", onTouchEnd, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);
  return () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", onTouchEnd);
    document.documentElement.removeEventListener("mouseleave", onLeave);
  };
}
