ALTER POLICY "Users can view their own profile" ON public.profiles USING ((select auth.uid()) = id);
ALTER POLICY "Users can create their own profile" ON public.profiles WITH CHECK ((select auth.uid()) = id);
ALTER POLICY "Users can update their own profile" ON public.profiles USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
ALTER POLICY "Users manage their own suggestions" ON public.suggestions USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users manage their own votes" ON public.votes USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
ALTER POLICY "Users manage their own watchlist" ON public.watchlist USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);