import { describe, expect, it, vi } from "vitest";

vi.mock("../src/text", () => ({ textValence: async () => 0.4 }));
vi.mock("../src/prosody", () => ({ prosodyLabels: async () => ({ valence: 0, arousal: 0.8, labels: [{ label: "stressed", p: 0.7 }] }) }));

import { scoreUtterance } from "../src";

describe("scoreUtterance", () => {
  it("text only", async () => {
    const s = await scoreUtterance({ text: "Danke, das hat super geklappt" });
    expect(s.source).toBe("text");
    expect(s.labels).toEqual([]);
  });
  it("with audio", async () => {
    const s = await scoreUtterance({ text: "ok", audio: new Int16Array(16000) });
    expect(s.source).toBe("text+audio");
    expect(s.arousal).toBe(0.8);
  });
});
