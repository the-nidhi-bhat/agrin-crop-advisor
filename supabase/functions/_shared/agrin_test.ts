import { ApiError, authFromRequest, fail } from "./agrin.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("authFromRequest rejects missing and invalid tokens and accepts a verified user", async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = Deno.env.get("SUPABASE_URL");
  const originalAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  Deno.env.set("SUPABASE_URL", "https://supabase.test");
  Deno.env.set("SUPABASE_ANON_KEY", "public-test-key");

  globalThis.fetch = async (_input, init) => {
    const authorization = new Headers(init?.headers).get("Authorization");
    if (authorization === "Bearer valid-test-token") {
      return Response.json({ id: "01234567-89ab-cdef-0123-456789abcdef" });
    }
    return Response.json({ message: "Invalid token" }, { status: 401 });
  };

  try {
    for (const authorization of [null, "Bearer expired-test-token"]) {
      try {
        await authFromRequest(new Request("https://functions.test", {
          headers: authorization ? { Authorization: authorization } : {},
        }));
        throw new Error("Expected invalid token to be rejected.");
      } catch (error) {
        assert(error instanceof ApiError, "Invalid authentication must return an API error.");
        assert(error.code === "unauthenticated", "Invalid authentication must return 401 semantics.");
        assert(error.status === 401, "Invalid authentication must return HTTP 401.");
      }
    }

    const verified = await authFromRequest(new Request("https://functions.test", {
      headers: { Authorization: "Bearer valid-test-token" },
    }));
    assert(
      verified.uid === "01234567-89ab-cdef-0123-456789abcdef",
      "The uid must come from the verified Supabase user.",
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) Deno.env.delete("SUPABASE_URL");
    else Deno.env.set("SUPABASE_URL", originalUrl);
    if (originalAnonKey === undefined) Deno.env.delete("SUPABASE_ANON_KEY");
    else Deno.env.set("SUPABASE_ANON_KEY", originalAnonKey);
  }
});

Deno.test("unexpected function errors are redacted from HTTP responses", async () => {
  const response = fail(new Error("private database connection detail"));
  const body = await response.json();

  assert(response.status === 500, "Unexpected errors must return a server error.");
  assert(
    !JSON.stringify(body).includes("private database connection detail"),
    "Internal error messages must not reach the caller.",
  );
});
