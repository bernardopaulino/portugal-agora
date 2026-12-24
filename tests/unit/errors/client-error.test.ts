import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

import { POST } from "@/app/api/client-error/route";
import { clientErrorSchema, toClientError } from "@/lib/errors/client-error";

describe("toClientError", () => {
  it("leva só a mensagem, a página e o código do Next", () => {
    const error = Object.assign(new TypeError("x is undefined"), { digest: "123", extra: "não" });
    expect(toClientError(error, "/lisboa")).toEqual({
      message: "TypeError: x is undefined",
      path: "/lisboa",
      digest: "123",
    });
  });

  it("aceita valores que não são Error, e corta o que é comprido", () => {
    expect(toClientError("falhou", "/").message).toBe("falhou");
    const long = toClientError(new Error("a".repeat(5000)), `/${"b".repeat(5000)}`);
    expect(clientErrorSchema.safeParse(long).success).toBe(true);
    expect(clientErrorSchema.safeParse(toClientError("", "/")).success).toBe(true);
  });
});

describe("POST /api/client-error", () => {
  let log: MockInstance<typeof console.error>;
  beforeEach(() => {
    log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => void vi.useRealTimers());
  const post = (body: string, headers: Record<string, string> = {}) =>
    POST(
      new Request("https://portugalagora.pt/api/client-error", { method: "POST", body, headers }),
    );
  const valid = JSON.stringify({ message: "Error: a\nb", path: "/lisboa" });

  it("escreve o erro numa linha só do log", async () => {
    expect((await post(valid, { "sec-fetch-site": "same-origin" })).status).toBe(204);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0]!.join(" ")).not.toContain("\n");
  });

  it("recusa campos a mais, corpos estranhos e pedidos de outros sites", async () => {
    expect((await post(JSON.stringify({ message: "a", path: "/", email: "x" }))).status).toBe(400);
    expect((await post("não é JSON")).status).toBe(400);
    expect((await post("a".repeat(3000))).status).toBe(400);
    expect((await post(valid, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(log).not.toHaveBeenCalled();
  });

  it("não deixa encher os logs", async () => {
    vi.useFakeTimers({ now: Date.now() + 120_000 });
    for (let i = 0; i < 50; i++) await post(valid);
    expect(log).toHaveBeenCalledTimes(20);
  });
});
