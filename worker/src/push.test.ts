import { describe, expect, it } from "vitest";
import { sendNotification, setVapidDetails } from "./push";

describe("worker web push", () => {
  it("expõe as funções usadas pelo worker", () => {
    expect(typeof sendNotification).toBe("function");
    expect(typeof setVapidDetails).toBe("function");
  });
});
