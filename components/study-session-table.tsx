import Link from "next/link";
import type { StudySession } from "@/lib/study-sessions";
import { DeleteSessionButton } from "@/components/study-session-form";

export function StudySessionTable({ sessions, editable = false }: { sessions: StudySession[]; editable?: boolean }) {
  if (!sessions.length) return <p className="py-8 text-muted-foreground">No study sessions found.</p>;
  return <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <caption className="sr-only">Study sessions{editable ? " with edit and delete controls" : " matching the selected filters"}</caption>
      <thead>
        <tr className="border-b text-muted-foreground">
          <th scope="col" className="p-3">Date</th>
          <th scope="col" className="p-3">Course</th>
          <th scope="col" className="p-3">Minutes</th>
          <th scope="col" className="p-3">Notes</th>{editable && <th scope="col" className="p-3">Actions</th>}</tr>
      </thead>
      <tbody>{sessions.map(session => <tr key={session.session_id} className="border-b last:border-0">
        <td className="whitespace-nowrap p-3">{session.session_date}</td>
        <td className="p-3">
          <span className="font-medium">{session.courses?.code ?? "Unavailable course"}</span>
          <span className="block text-xs text-muted-foreground">{session.courses?.name}</span>
        </td>
        <td className="p-3 tabular-nums">{session.duration_minutes}</td>
        <td className="max-w-sm whitespace-pre-wrap break-words p-3">{session.notes || "—"}</td>
        {editable && <td className="p-3">
          <div className="flex items-center gap-3">
            <Link href={`/?edit=${session.session_id}#session-form`} className="underline" aria-label={`Edit session ${session.session_id}`}>Edit</Link>
            <DeleteSessionButton id={session.session_id} />
          </div>
        </td>}
      </tr>)}</tbody>
    </table>
  </div>;
}
