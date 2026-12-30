import { describe, expect, it } from "vitest";

import {
  SPLASH_DURATION_MS,
  SPLASH_FADE_MS,
} from "@/components/layout/SplashScreen";

describe("SplashScreen — заставка при входе", () => {
  it("держится не меньше 5 секунд до начала исчезновения", () => {
    expect(SPLASH_DURATION_MS).toBeGreaterThanOrEqual(5000);
    expect(SPLASH_DURATION_MS + SPLASH_FADE_MS).toBeGreaterThan(5000);
  });
});
