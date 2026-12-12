import { Suspense } from "react";
import { getCourses, getSessions, validId } from "@/lib/study-sessions";
import { StudySessionForm } from "@/components/study-session-form";
import { StudySessionTable } from "@/components/study-session-table";

type Params = Promise<{ edit?: string; saved?: string }>;

async function Sessions({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  try {
    const [courses, sessions] = await Promise.all([getCourses(), getSessions()]);
    const editing = typeof params.edit === "string" && validId(params.edit)
      ? sessions.find(row => String(row.session_id) === params.edit) : undefined;
    const messages: Record<string, string> = { created: "Session added.", updated: "Session updated.", deleted: "Session deleted." };
    return <>
      {typeof params.saved === "string" && messages[params.saved] && <p role="status" className="notice">{messages[params.saved]}</p>}
      {params.edit && !editing && <p role="alert" className="text-destructive">Session not found. You can add a new session below.</p>}
      <section id="session-form" className="panel max-w-2xl">
        <h2 className="mb-5 text-xl font-semibold">{editing ? "Edit session" : "Record a session"}</h2>
        <StudySessionForm key={editing?.session_id ?? `new-${params.saved ?? ""}`} courses={courses} session={editing} />
      </section>
      <section className="panel">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Your sessions</h2>
          <span className="text-sm text-muted-foreground">{sessions.length} total</span>
        </div>
        <StudySessionTable sessions={sessions} editable />
      </section>
    </>;
  } catch (error) {
    return <p role="alert" className="panel text-destructive">{error instanceof Error ? error.message : "Unable to load sessions."} Reload the page to try again.</p>;
  }
}

export default function Home({ searchParams }: { searchParams: Params }) {
  return <main className="page-shell">
    <header>
      <p className="eyebrow">Study tracker</p>
      <h1 className="page-title">Make time for learning.</h1>
      <p className="mt-3 text-muted-foreground">Record your study time, keep notes, and track your progress by course.</p>
    </header>
    <Suspense fallback={<p role="status">Loading study sessions…</p>}>
      <Sessions searchParams={searchParams} />
    </Suspense>
  </main>;
}
