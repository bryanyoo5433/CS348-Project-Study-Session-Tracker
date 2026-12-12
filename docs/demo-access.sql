-- Run in the connected project's Supabase SQL Editor only if the demo app
-- cannot read/write the existing tables. This intentionally allows shared
-- anonymous CRUD, matching the class-demo policy; it is not per-user security.
-- It does not recreate tables, delete data, or insert sample courses.
BEGIN;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.courses, public.study_sessions TO anon, authenticated;

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all courses" ON public.courses;
CREATE POLICY "Allow all courses" ON public.courses
FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all study sessions" ON public.study_sessions;
CREATE POLICY "Allow all study sessions" ON public.study_sessions
FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
COMMIT;

-- Check that sample data exists in this same project.
SELECT course_id, code, name FROM public.courses ORDER BY course_id;
SELECT count(*) AS session_count FROM public.study_sessions;
