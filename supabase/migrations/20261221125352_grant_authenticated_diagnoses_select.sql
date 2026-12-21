-- Authenticated history reads remain constrained by the owner-only RLS policy.
GRANT SELECT ON TABLE public.diagnoses TO authenticated;
