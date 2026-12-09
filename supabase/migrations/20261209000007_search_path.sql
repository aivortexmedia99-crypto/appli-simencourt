-- Audit Supabase : chemin de recherche fixé sur les deux derniers utilitaires.
alter function private.fmt_date(timestamptz) set search_path = pg_catalog;
alter function private.role_reads(member_role, channel_kind) set search_path = public;
