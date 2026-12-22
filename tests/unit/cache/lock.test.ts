import { beforeEach, describe, expect, it } from "vitest";

import { acquire, release, resetMemoryStore } from "@/lib/cache/source-store";

/* O cadeado com dono, no armazém em memória (sem Redis). */

beforeEach(() => resetMemoryStore());

describe("cadeado com dono", () => {
  it("só um o apanha; depois de libertado, outro pode apanhá-lo", async () => {
    const first = await acquire("teste", 60);
    expect(first).not.toBeNull();
    expect(await acquire("teste", 60)).toBeNull();
    await release("teste", first!);
    expect(await acquire("teste", 60)).not.toBeNull();
  });

  it("quem não é o dono não o liberta", async () => {
    const owner = await acquire("teste", 60);
    await release("teste", "outro-token");
    expect(await acquire("teste", 60)).toBeNull();
    await release("teste", owner!);
    expect(await acquire("teste", 60)).not.toBeNull();
  });
});
