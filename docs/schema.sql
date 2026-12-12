-- Reference copy of the existing database design. No migration is needed.
-- Do not run against tables that already exist.
CREATE TABLE courses (
    course_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL
);

CREATE TABLE study_sessions (
    session_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    course_id BIGINT NOT NULL,
    session_date DATE NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    notes TEXT,
    FOREIGN KEY (course_id) REFERENCES courses(course_id) ON DELETE CASCADE
);

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;

-- Existing single-user class-demo policies, not per-user access control.
CREATE POLICY "Allow all courses" ON courses
FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all study sessions" ON study_sessions
FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
