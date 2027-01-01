import { describe, expect, it } from "vitest";

import {
  SPLASH_DURATION_MS,
  SPLASH_FADE_MS,
} from "@/components/layout/SplashScreen";

describe("SplashScreen — заставка при входе", () => {
  it("держится 3 секунды до начала исчезновения", () => {
    expect(SPLASH_DURATION_MS).toBe(3000);
    expect(SPLASH_DURATION_MS + SPLASH_FADE_MS).toBeGreaterThanOrEqual(3000);
    expect(SPLASH_DURATION_MS + SPLASH_FADE_MS).toBeLessThanOrEqual(4000);
  });
});
