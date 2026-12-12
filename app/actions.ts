"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validDate, validId } from "@/lib/study-sessions";

export type ActionState = { error: string };

export async function saveSession(_previous: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get("session_id") ?? "");
  const course = String(form.get("course_id") ?? "");
  const date = String(form.get("session_date") ?? "");
  const duration = String(form.get("duration_minutes") ?? "");
  const notes = String(form.get("notes") ?? "").trim();
  if (id && !validId(id)) return { error: "Invalid session ID." };
  if (!validId(course)) return { error: "Select a course." };
  if (!validDate(date)) return { error: "Enter a valid session date." };
  if (!/^\d+$/.test(duration) || Number(duration) < 1 || Number(duration) > 2147483647) {
    return { error: "Duration must be a positive whole number (at most 2147483647)." };
  }
  const values = { course_id: course, session_date: date, duration_minutes: Number(duration), notes: notes || null };
  try {
    const supabase = await createClient();
    // Never supply an identity ID on INSERT. UPDATE targets exactly one primary key.
    const query = id
      ? supabase.from("study_sessions") // Which table
        .update(values) // New field values
        .eq("session_id", id) // Which row
      : supabase.from("study_sessions")
        .insert(values);
    const { data, error } = await query.select("session_id").maybeSingle();
    if (error) return { error: error.code === "23503" ? "That course no longer exists. Refresh and choose another course." : "Could not save the session. Check the connection and database policies." };
    if (!data) return { error: "The session no longer exists or you cannot update it." };
  } catch {
    return { error: "Could not reach the database. Please try again." };
  }
  revalidatePath("/");
  revalidatePath("/report");
  redirect(id ? "/?saved=updated" : "/?saved=created");
}

export async function deleteSession(_previous: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get("session_id") ?? "");
  if (!validId(id)) return { error: "Invalid session ID." };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("study_sessions").delete()
      .eq("session_id", id).select("session_id").maybeSingle();
    if (error) return { error: "Could not delete the session. Please try again." };
    if (!data) return { error: "The session no longer exists or you cannot delete it." };
  } catch {
    return { error: "Could not reach the database. Please try again." };
  }
  revalidatePath("/");
  revalidatePath("/report");
  redirect("/?saved=deleted");
}
