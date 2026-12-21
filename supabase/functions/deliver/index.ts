import "@supabase/functions-js/edge-runtime.d.ts";
import {
  authFromRequest,
  corsResponse,
  fail,
  httpError,
} from "../_shared/agrin.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return corsResponse();

  try {
    await authFromRequest(req);
    throw httpError("failed-precondition", "SMS delivery is not configured.");
  } catch (err) {
    return fail(err);
  }
});