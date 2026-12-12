-- Kayal reads and writes data only through its own backend (Prisma, connected as
-- the "postgres" role, which bypasses row-level security). Supabase also exposes
-- every table in "public" through its auto-generated REST/GraphQL API to the
-- "anon" and "authenticated" roles, using keys that are public by design.
-- Lock that path: turn on RLS with no policies and revoke table access, so
-- password hashes, OTPs, addresses and orders can't be read with the anon key.
--
-- Safe on plain PostgreSQL too: the role checks skip the grants when the
-- Supabase roles don't exist.

DO $$
DECLARE
  t record;
  has_anon boolean := EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon');
  has_auth boolean := EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated');
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    IF has_anon THEN EXECUTE format('REVOKE ALL ON public.%I FROM anon', t.tablename); END IF;
    IF has_auth THEN EXECUTE format('REVOKE ALL ON public.%I FROM authenticated', t.tablename); END IF;
  END LOOP;

  -- Tables created by later migrations get the same treatment by default.
  IF has_anon THEN
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
  END IF;
  IF has_auth THEN
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM authenticated;
  END IF;
END $$;
