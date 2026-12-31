import { useEffect, useRef, useState } from "react";

/** Hides the cursor after a period of stillness; restores it on movement. */
export function useAutoHideCursor(delay = 3000) {
  const [hidden, setHidden] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const arm = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setHidden(true), delay);
    };
    const onMove = () => {
      setHidden(false);
      arm();
    };
    if (window.matchMedia("(pointer: coarse)").matches) return undefined;
    arm();
    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [delay]);

  return hidden;
}

/** True once the viewport is large enough for the intended experience. */
export function useLargeScreen() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const check = () => setOk(window.innerWidth >= 1024 && window.innerHeight >= 480);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return ok;
}
