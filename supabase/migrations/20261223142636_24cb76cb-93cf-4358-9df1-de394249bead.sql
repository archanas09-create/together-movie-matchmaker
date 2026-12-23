CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  preferred_language text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can create their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, NULLIF(left(NEW.raw_user_meta_data ->> 'display_name', 80), ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- movies
CREATE TABLE public.movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  year integer NOT NULL,
  runtime_minutes integer NOT NULL,
  language text NOT NULL,
  blurb text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX movies_language_idx ON public.movies (language);
GRANT SELECT ON public.movies TO authenticated;
GRANT ALL ON public.movies TO service_role;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view movies" ON public.movies FOR SELECT TO authenticated USING (true);

-- context tags
CREATE TABLE public.context_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('who', 'mood')),
  slug text NOT NULL,
  label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (kind, slug)
);
GRANT SELECT ON public.context_tags TO authenticated;
GRANT ALL ON public.context_tags TO service_role;
ALTER TABLE public.context_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view context tags" ON public.context_tags FOR SELECT TO authenticated USING (true);

-- movie tags
CREATE TABLE public.movie_tags (
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.context_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (movie_id, tag_id)
);
CREATE INDEX movie_tags_tag_id_idx ON public.movie_tags (tag_id);
GRANT SELECT ON public.movie_tags TO authenticated;
GRANT ALL ON public.movie_tags TO service_role;
ALTER TABLE public.movie_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users can view movie tags" ON public.movie_tags FOR SELECT TO authenticated USING (true);

-- suggestions
CREATE TABLE public.suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  who text NOT NULL,
  mood text NOT NULL,
  time_choice text NOT NULL,
  language text NOT NULL,
  score integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, movie_id, who, mood, time_choice, language)
);
CREATE INDEX suggestions_movie_id_idx ON public.suggestions (movie_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suggestions TO authenticated;
GRANT ALL ON public.suggestions TO service_role;
ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own suggestions" ON public.suggestions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- votes
CREATE TABLE public.votes (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  value smallint NOT NULL CHECK (value IN (-1, 1)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, movie_id)
);
CREATE INDEX votes_movie_id_idx ON public.votes (movie_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.votes TO authenticated;
GRANT ALL ON public.votes TO service_role;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own votes" ON public.votes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER votes_set_updated_at BEFORE UPDATE ON public.votes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- watchlist
CREATE TABLE public.watchlist (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  movie_id uuid NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  watched boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, movie_id)
);
CREATE INDEX watchlist_movie_id_idx ON public.watchlist (movie_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.watchlist TO authenticated;
GRANT ALL ON public.watchlist TO service_role;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own watchlist" ON public.watchlist FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- sample data
INSERT INTO public.context_tags (kind, slug, label, sort_order) VALUES
  ('who', 'solo', 'Just me', 1),
  ('who', 'partner', 'My partner', 2),
  ('who', 'friends', 'Friends', 3),
  ('who', 'family', 'Family', 4),
  ('mood', 'feelgood', 'Feel-good', 1),
  ('mood', 'laugh', 'Make me laugh', 2),
  ('mood', 'thrill', 'Edge of my seat', 3),
  ('mood', 'emotional', 'A good cry', 4),
  ('mood', 'think', 'Something to think about', 5);

INSERT INTO public.movies (slug, title, year, runtime_minutes, language, blurb) VALUES
  ('queen', 'Queen', 2014, 146, 'hindi', 'A jilted bride takes her honeymoon alone and finds herself.'),
  ('znmd', 'Zindagi Na Milegi Dobara', 2011, 155, 'hindi', 'Three friends, one road trip across Spain, a few overdue truths.'),
  ('andhadhun', 'Andhadhun', 2018, 139, 'hindi', 'A blind pianist witnesses something he should not have.'),
  ('tzp', 'Taare Zameen Par', 2007, 165, 'hindi', 'A teacher sees what everyone else missed in a struggling child.'),
  ('lunchbox', 'The Lunchbox', 2013, 104, 'hindi', 'A wrongly delivered lunch starts a quiet exchange of letters.'),
  ('kahaani', 'Kahaani', 2012, 122, 'hindi', 'A pregnant woman searches Kolkata for her missing husband.'),
  ('paddington2', 'Paddington 2', 2017, 103, 'english', 'A very polite bear is framed for a theft he did not commit.'),
  ('knivesout', 'Knives Out', 2019, 130, 'english', 'A wealthy novelist dies and every relative has a motive.'),
  ('beforesunrise', 'Before Sunrise', 1995, 101, 'english', 'Two strangers spend one night walking and talking in Vienna.'),
  ('budapest', 'The Grand Budapest Hotel', 2014, 99, 'english', 'A legendary concierge and his lobby boy in a stolen-painting caper.'),
  ('arrival', 'Arrival', 2016, 116, 'english', 'A linguist is asked to speak with visitors from elsewhere.'),
  ('coco', 'Coco', 2017, 105, 'english', 'A boy who loves music crosses into the Land of the Dead.'),
  ('drishyam', 'Drishyam', 2013, 160, 'malayalam', 'An ordinary man goes to extraordinary lengths to protect his family.'),
  ('kumbalangi', 'Kumbalangi Nights', 2019, 135, 'malayalam', 'Four bickering brothers slowly learn to become a family.'),
  ('96', '96', 2018, 158, 'tamil', 'School sweethearts meet again at a reunion, twenty-two years on.'),
  ('soorarai', 'Soorarai Pottru', 2020, 153, 'tamil', 'A village man dreams of an airline anyone can afford.'),
  ('vikramvedha', 'Vikram Vedha', 2017, 147, 'tamil', 'A cop hunts a gangster who keeps answering with stories.'),
  ('jersey', 'Jersey', 2019, 157, 'telugu', 'A failed cricketer returns to the game in his late thirties for his son.'),
  ('ene', 'Ee Nagaraniki Emaindi', 2018, 140, 'telugu', 'Four friends, one drunken plan, and a trip to Goa.'),
  ('athreya', 'Agent Sai Srinivasa Athreya', 2019, 148, 'telugu', 'A small-town detective stumbles onto a case far bigger than him.');

INSERT INTO public.movie_tags (movie_id, tag_id)
SELECT m.id, t.id
FROM (VALUES
  ('queen','who','solo'),('queen','who','friends'),('queen','mood','feelgood'),('queen','mood','laugh'),
  ('znmd','who','friends'),('znmd','mood','feelgood'),
  ('andhadhun','who','friends'),('andhadhun','who','partner'),('andhadhun','who','solo'),('andhadhun','mood','thrill'),
  ('tzp','who','family'),('tzp','mood','emotional'),
  ('lunchbox','who','partner'),('lunchbox','who','solo'),('lunchbox','mood','emotional'),('lunchbox','mood','think'),
  ('kahaani','who','solo'),('kahaani','who','partner'),('kahaani','mood','thrill'),
  ('paddington2','who','family'),('paddington2','mood','feelgood'),('paddington2','mood','laugh'),
  ('knivesout','who','friends'),('knivesout','who','family'),('knivesout','who','partner'),('knivesout','mood','thrill'),('knivesout','mood','laugh'),
  ('beforesunrise','who','partner'),('beforesunrise','who','solo'),('beforesunrise','mood','think'),('beforesunrise','mood','emotional'),
  ('budapest','who','friends'),('budapest','who','partner'),('budapest','mood','laugh'),
  ('arrival','who','solo'),('arrival','who','partner'),('arrival','mood','think'),
  ('coco','who','family'),('coco','mood','emotional'),('coco','mood','feelgood'),
  ('drishyam','who','family'),('drishyam','who','friends'),('drishyam','mood','thrill'),
  ('kumbalangi','who','friends'),('kumbalangi','who','solo'),('kumbalangi','mood','emotional'),('kumbalangi','mood','feelgood'),
  ('96','who','partner'),('96','who','solo'),('96','mood','emotional'),
  ('soorarai','who','family'),('soorarai','who','solo'),('soorarai','mood','feelgood'),('soorarai','mood','emotional'),
  ('vikramvedha','who','friends'),('vikramvedha','mood','thrill'),('vikramvedha','mood','think'),
  ('jersey','who','family'),('jersey','who','partner'),('jersey','mood','emotional'),
  ('ene','who','friends'),('ene','mood','laugh'),
  ('athreya','who','friends'),('athreya','who','solo'),('athreya','mood','thrill'),('athreya','mood','laugh')
) AS v(movie_slug, kind, tag_slug)
JOIN public.movies m ON m.slug = v.movie_slug
JOIN public.context_tags t ON t.kind = v.kind AND t.slug = v.tag_slug;