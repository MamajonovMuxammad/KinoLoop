import { useCallback, useEffect, useRef, useState } from "react";

const HIDE_AFTER_MS = 3000;

/** Было ли движение за последние 3 секунды. */
export function useAwake() {
  const [awake, setAwake] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAwake(false), HIDE_AFTER_MS);
  }, []);
  const sleep = useCallback(() => {
    clearTimeout(timer.current);
    setAwake(false);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return { awake, wake, sleep };
}
