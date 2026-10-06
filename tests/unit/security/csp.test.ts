import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/security/csp";

const directives = (csp: string) =>
  Object.fromEntries(csp.split("; ").map((d) => [d.split(" ")[0], d.split(" ").slice(1)]));

describe("Content-Security-Policy", () => {
  const prod = directives(buildContentSecurityPolicy({ nonce: "abc", isDev: false }));
  const dev = directives(buildContentSecurityPolicy({ nonce: "abc", isDev: true }));

  it("produção: scripts só com nonce + strict-dynamic, sem unsafe-*", () => {
    expect(prod["script-src"]).toEqual(["'self'", "'nonce-abc'", "'strict-dynamic'"]);
    expect(prod["style-src"]).toEqual(["'self'", "'nonce-abc'"]);
    expect(JSON.stringify(prod)).not.toContain("unsafe");
  });
  it("bloqueia envio a terceiros, frames, plugins e troca de base", () => {
    expect(prod["connect-src"]).toEqual(["'self'"]);
    expect(prod["frame-ancestors"]).toEqual(["'none'"]);
    expect(prod["object-src"]).toEqual(["'none'"]);
    expect(prod["base-uri"]).toEqual(["'self'"]);
    expect(prod["upgrade-insecure-requests"]).toEqual([]);
  });
  it("permite o worker do leitor de PDF", () => expect(prod["worker-src"]).toEqual(["'self'", "blob:"]));
  it("desenvolvimento: libera só o necessário para o modo dev", () => {
    expect(dev["script-src"]).toContain("'unsafe-eval'");
    expect(dev["connect-src"]).toContain("ws:");
    expect(dev["upgrade-insecure-requests"]).toBeUndefined();
  });
});
