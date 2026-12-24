import { useCallback, useEffect, useState } from "react";
import { LocalstorageServiceWindow } from "@/services/localstorage.service.window";

export const MAX_OFFSET_MS = 300;

const STORAGE_KEY = "rhythm-rave/offset-ms";
const storage = new LocalstorageServiceWindow();

/** Delay of the sound on this device, kept in the browser. */
export const useOffset = () => {
  const [offset_ms, setOffsetState] = useState(0);

  useEffect(() => {
    const stored = Number(storage.getItem(STORAGE_KEY));
    if (Number.isFinite(stored) && Math.abs(stored) <= MAX_OFFSET_MS) {
      setOffsetState(stored);
    }
  }, []);

  const setOffset = useCallback((value: number) => {
    setOffsetState(value);
    storage.setItem(STORAGE_KEY, String(value));
  }, []);

  return { offset_ms, setOffset };
};
