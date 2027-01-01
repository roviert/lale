"use client";

import { useEffect } from "react";

/**
 * Гостевой лендинг занимает ровно один экран: прокрутка вниз заблокирована,
 * пока посетитель не нажмёт «Начать 2 месяца бесплатно» (переход на /register).
 */
export function LandingScrollLock() {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.landingLocked;

    root.dataset.landingLocked = "true";
    window.scrollTo(0, 0);

    return () => {
      if (previous === undefined) {
        delete root.dataset.landingLocked;
      } else {
        root.dataset.landingLocked = previous;
      }
    };
  }, []);

  return null;
}
