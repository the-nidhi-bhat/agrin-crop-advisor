import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";

assert.match(process.env.VITE_SUPABASE_URL, /^http:\/\/127\.0\.0\.1:\d+$/);
const client = () =>
  createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
(async () => {
  const a = client(), b = client();
  const uid = (await a.auth.signInAnonymously()).data.user.id;
  assert.ok((await b.auth.signInAnonymously()).data.user.id);
  const own = a.storage.from("uploads"), other = b.storage.from("uploads");
  const path = uid + "/" + crypto.randomUUID() + ".png",
    bytes = new Blob([
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    ], { type: "image/png" });
  assert.ok(
    (await own.upload(uid + "/" + crypto.randomUUID() + ".png", bytes, {
      contentType: "image/png",
    })).error,
  );
  assert.ok((await b.rpc("reserve_upload", { p_path: path })).error);
  const reserve = await a.rpc("reserve_upload", { p_path: path });
  console.log("reserve", reserve.data, reserve.error?.code);
  assert.equal(reserve.data, true);
  const up = await own.upload(path, bytes, { contentType: "image/png" });
  assert.ok(!up.error);
  assert.ok((await own.download(path)).data);
  assert.ok((await other.download(path)).error);
  assert.ok((await other.createSignedUrl(path, 300)).error);
  assert.ok(
    (await other.upload(uid + "/" + crypto.randomUUID() + ".png", bytes, {
      contentType: "image/png",
    })).error,
  );
  const invalid = uid + "/" + crypto.randomUUID() + ".svg";
  assert.equal((await a.rpc("reserve_upload", { p_path: invalid })).data, true);
  assert.ok(
    (await own.upload(
      invalid,
      new Blob(["<svg/>"], { type: "image/svg+xml" }),
      { contentType: "image/svg+xml" },
    )).error,
  );
  console.log("ownership, signing and mime checks passed");
  const jwt = (await a.auth.getSession()).data.session.access_token;
  const rpc = async (endpoint, body) => {
    const r = await fetch(
      process.env.VITE_SUPABASE_URL + "/rest/v1/rpc/" + endpoint,
      {
        method: "POST",
        headers: {
          apikey: process.env.VITE_SUPABASE_ANON_KEY,
          authorization: "Bearer " + jwt,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    return { data: await r.json(), error: !r.ok };
  };
  const results = await Promise.all(
    Array.from(
      { length: 10 },
      () => rpc("rate_limit_check", { p_endpoint: "diagnose", p_max_check: 5 }),
    ),
  );
  console.log(
    "concurrency",
    results.filter((x) => x.data?.[0]?.ok).length,
    results.filter((x) => x.error).length,
  );
  const uploads = await Promise.all(
    Array.from({ length: 22 }, () =>
      rpc("reserve_upload", {
        p_path: uid + "/" + crypto.randomUUID() + ".png",
      })),
  );
  assert.equal(uploads.filter((x) => x.data === true).length, 18);
  console.log("20 reservations enforced");
  assert.equal(results.filter((x) => x.data?.[0]?.ok).length, 5);
  assert.ok(results.every((x) => !x.error));
  console.log("parallel quota 5/10 passed");
  await a.auth.signOut();
  await b.auth.signOut();
  process.exit(0);
})().catch((e) => {
  console.log(
    e.name,
    e.code,
    e.stack.split("\n").find((x) => x.includes("storage.integration.mjs")),
  );
  process.exit(1);
});
