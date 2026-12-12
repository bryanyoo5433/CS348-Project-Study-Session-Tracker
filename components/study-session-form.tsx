"use client";

import { useActionState } from "react";
import Link from "next/link";
import { saveSession, deleteSession } from "@/app/actions";
import type { Course, StudySession } from "@/lib/study-sessions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function StudySessionForm({ courses, session }: { courses: Course[]; session?: StudySession }) {
  const [state, action, pending] = useActionState(saveSession, { error: "" });
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="session_id" value={session?.session_id ?? ""} />
      <div className="space-y-2">
        <Label htmlFor="course_id">Course</Label>
        <select id="course_id" name="course_id" required defaultValue={session?.course_id ?? ""} className="field">
          <option value="" disabled>Select a course</option>
          {courses.map(course => <option key={course.course_id} value={course.course_id}>{course.code} — {course.name}</option>)}
        </select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="session_date">Date</Label>
          <Input id="session_date" name="session_date" type="date" required defaultValue={session?.session_date} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration_minutes">Duration (minutes)</Label>
          <Input id="duration_minutes" name="duration_minutes" type="number" min="1" max="2147483647" step="1" required defaultValue={session?.duration_minutes} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes <span className="text-muted-foreground">(optional)</span>
        </Label>
        <textarea id="notes" name="notes" rows={3} className="field" defaultValue={session?.notes ?? ""} placeholder="What did you work on?" />
      </div>
      {!courses.length && <p role="status">No courses available. Add courses in Supabase before recording a session.</p>}
      {state.error && <p role="alert" className="text-destructive">{state.error}</p>}
      <div className="flex items-center gap-4">
        <Button disabled={pending || !courses.length}>{pending ? "Saving…" : session ? "Save changes" : "Add session"}</Button>{session && <Link href="/" className="text-sm underline">Cancel editing</Link>}</div>
    </form>
  );
}

export function DeleteSessionButton({ id }: { id: number }) {
  const [state, action, pending] = useActionState(deleteSession, { error: "" });
  return <form action={action} onSubmit={event => { if (!window.confirm("Delete this study session? This cannot be undone.")) event.preventDefault(); }}>
    <input type="hidden" name="session_id" value={id} />
    <Button variant="ghost" size="sm" disabled={pending} aria-label={`Delete session ${id}`}>{pending ? "Deleting…" : "Delete"}</Button>
    {state.error && <p role="alert" className="max-w-60 text-sm text-destructive">{state.error}</p>}
  </form>;
}
