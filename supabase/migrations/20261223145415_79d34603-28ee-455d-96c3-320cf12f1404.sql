ALTER TABLE public.movies
  ADD COLUMN tmdb_id integer UNIQUE,
  ADD COLUMN poster_path text;

CREATE TABLE public.catalogue_sync (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  last_synced_at timestamptz NOT NULL DEFAULT 'epoch'
);
GRANT ALL ON public.catalogue_sync TO service_role;
ALTER TABLE public.catalogue_sync ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only the server manages catalogue sync" ON public.catalogue_sync FOR ALL TO service_role USING (true) WITH CHECK (true);

INSERT INTO public.catalogue_sync (id) VALUES (true);