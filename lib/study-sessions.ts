import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Course = { course_id: number; code: string; name: string };
export type StudySession = {
  session_id: number;
  course_id: number;
  session_date: string;
  duration_minutes: number;
  notes: string | null;
  courses: { code: string; name: string } | null;
};
export type Filters = { course?: string; from?: string; to?: string };

// IDs stay as decimal strings in forms and query parameters.
export function validId(value: string) {
  return /^[1-9]\d*$/.test(value) && BigInt(value) <= BigInt("9223372036854775807");
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateFilters(filters: Filters) {
  if (filters.course && !validId(filters.course)) return "Choose a valid course.";
  if ((filters.from && !validDate(filters.from)) || (filters.to && !validDate(filters.to))) {
    return "Enter valid start and end dates.";
  }
  if (filters.from && filters.to && filters.from > filters.to) return "Start date must be on or before end date.";
  return null;
}

export async function getCourses(): Promise<Course[]> {
  const supabase = await createClient();
  const rows: Course[] = [];
  // Continue until an empty page, even if the project's API cap is below 500.
  while (true) {
    const { data, error } = await supabase.from("courses")
      .select("course_id, code, name").order("course_id")
      .range(rows.length, rows.length + 499);
    if (error) throw new Error("Could not load courses. Check the database connection and policies.");
    if (!data.length) return rows;
    rows.push(...data);
  }
}

export async function getSessions(filters: Filters = {}): Promise<StudySession[]> {
  const invalid = validateFilters(filters);
  if (invalid) throw new Error(invalid);
  const supabase = await createClient();
  const rows: StudySession[] = [];
  while (true) {
    // Supabase follows the course_id foreign key to include the related course.
    let query = supabase.from("study_sessions")
      .select("session_id, course_id, session_date, duration_minutes, notes, courses(code, name)")
      .order("session_date", { ascending: false }).order("session_id", { ascending: false });
    if (filters.course) query = query.eq("course_id", filters.course);
    if (filters.from) query = query.gte("session_date", filters.from);
    if (filters.to) query = query.lte("session_date", filters.to);
    const { data, error } = await query.range(rows.length, rows.length + 499);
    if (error) throw new Error("Could not load study sessions. Check the database connection and policies.");
    if (!data.length) return rows;
    // Without generated Supabase schema types, explicitly describe the FK result.
    rows.push(...(data as unknown as StudySession[]));
  }
}
