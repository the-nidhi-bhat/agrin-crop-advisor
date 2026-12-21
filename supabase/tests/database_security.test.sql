BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT extensions.plan(12);

SELECT extensions.ok(NOT has_function_privilege('anon','public.reserve_upload(text)','execute'), 'anon cannot reserve');
SELECT extensions.ok(NOT has_table_privilege('authenticated','public.upload_reservations','insert'), 'cannot forge reservations');
SELECT extensions.ok(NOT has_table_privilege('authenticated','public.diagnoses','update'), 'cannot edit reports directly');
SELECT extensions.ok(NOT has_table_privilege('authenticated','public.profiles','update'), 'cannot edit retired fields');

INSERT INTO auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  is_anonymous
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'security-owner@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    false
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'security-other@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    false
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.diagnoses (id, user_id, crop, image_path, status)
VALUES
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '11111111-1111-4111-8111-111111111111',
    'Wheat',
    '11111111-1111-4111-8111-111111111111/abcdef01-2345-6789-abcd-ef0123456789.jpg',
    'success'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    '22222222-2222-4222-8222-222222222222',
    'Mango',
    '22222222-2222-4222-8222-222222222222/abcdef01-2345-6789-abcd-ef0123456789.jpg',
    'success'
  );

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);

SELECT extensions.is(
  (SELECT count(*)::integer FROM public.diagnoses),
  1,
  'authenticated user sees only their own diagnosis'
);
SELECT extensions.is(
  (SELECT count(*)::integer FROM public.diagnoses WHERE id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'authenticated user cannot read another user diagnosis by id'
);
SELECT extensions.is(
  (
    SELECT count(*)::integer
    FROM generate_series(1, 5) AS attempt
    CROSS JOIN LATERAL public.rate_limit_check('diagnose', 5 + attempt * 0)
    WHERE ok
  ),
  5,
  'rate limiter grants only the configured first five requests'
);
SELECT extensions.is(
  (SELECT ok FROM public.rate_limit_check('diagnose', 5)),
  false,
  'rate limiter rejects the next request'
);
SELECT extensions.throws_ok(
  $$SELECT * FROM public.rate_limit_check('unbounded', 1000)$$,
  '22023',
  'Invalid rate-limit endpoint or quota.',
  'rate limiter rejects caller-controlled endpoint quotas'
);
SELECT extensions.is(
  (
    SELECT count(*)::integer
    FROM generate_series(1, 20) AS attempt
    CROSS JOIN LATERAL public.rate_limit_check('upload', 20 + attempt * 0)
    WHERE ok
  ),
  20,
  'upload quota permits up to twenty owner-scoped uploads per hour'
);
SELECT extensions.is(
  (SELECT ok FROM public.rate_limit_check('upload', 20)),
  false,
  'upload quota rejects excess uploads'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
SELECT extensions.is(
  (SELECT ok FROM public.rate_limit_check('diagnose', 5)),
  true,
  'rate limit counters are isolated per authenticated user'
);

SELECT * FROM extensions.finish();
ROLLBACK;
