-- Stage 3: supports a selected course plus an optional date range,
-- ordered by session_date DESC, session_id DESC in getSessions().
-- Already added to the demo database through the Supabase SQL Editor.
-- Does not change existing session data or physically cluster the table.
CREATE INDEX IF NOT EXISTS study_sessions_course_date_idx
ON public.study_sessions (course_id, session_date DESC, session_id DESC);

-- Verify the actual index definitions, including the primary/unique indexes.
-- IF NOT EXISTS checks the name, not whether an older definition is equivalent.
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('courses', 'study_sessions')
ORDER BY tablename, indexname;
