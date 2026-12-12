import { Suspense } from "react";
import Link from "next/link";
import { getCourses, getSessions, validateFilters } from "@/lib/study-sessions";
import { StudySessionTable } from "@/components/study-session-table";
import { Button } from "@/components/ui/button";

type Params = Promise<Record<string, string | string[] | undefined>>;
async function Report({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const filters = {
    course: typeof params.course === "string" ? params.course : "",
    from: typeof params.from === "string" ? params.from : "",
    to: typeof params.to === "string" ? params.to : "",
  };
  try {
    const courses = await getCourses();
    const invalid = validateFilters(filters) || (filters.course && !courses.some(course => String(course.course_id) === filters.course) ? "That course no longer exists. Choose another course." : null);
    const sessions = invalid ? [] : await getSessions(filters);
    const total = sessions.reduce((sum, session) => sum + session.duration_minutes, 0);
    const average = sessions.length ? (total / sessions.length).toFixed(1) : "0.0";
    return <>
      <form action="/report" method="get" className="panel grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="course" className="mb-2 block text-sm font-medium">Course</label>
          <select className="field" id="course" name="course" defaultValue={filters.course} key={filters.course}>
            <option value="">All courses</option>{courses.map(course => <option key={course.course_id} value={course.course_id}>{course.code} — {course.name}</option>)}</select>
        </div>
        <div>
          <label htmlFor="from" className="mb-2 block text-sm font-medium">From (inclusive)</label>
          <input className="field" id="from" name="from" type="date" defaultValue={filters.from} key={filters.from} />
        </div>
        <div>
          <label htmlFor="to" className="mb-2 block text-sm font-medium">To (inclusive)</label>
          <input className="field" id="to" name="to" type="date" defaultValue={filters.to} key={filters.to} />
        </div>
        <div className="flex items-center gap-4">
          <Button>Apply filters</Button>
          <Link href="/report" className="text-sm underline">Reset</Link>
        </div>
      </form>
      {invalid ? <p role="alert" className="text-destructive">{invalid}</p> : <>
        <section aria-label="Report statistics" className="grid gap-4 sm:grid-cols-3">{[["Sessions", sessions.length], ["Total minutes", total], ["Average minutes / session", average]].map(([label, value]) => <div className="panel" key={label}>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-3 text-4xl font-semibold tabular-nums">{value}</p>
        </div>)}</section>
        <section className="panel">
          <h2 className="mb-4 text-xl font-semibold">Matching sessions</h2>
          <StudySessionTable sessions={sessions} />
        </section>
      </>}
    </>;
  } catch (error) {
    return <p role="alert" className="panel text-destructive">{error instanceof Error ? error.message : "Unable to load report."} Reload the page to try again.</p>;
  }
}
export default function ReportPage({ searchParams }: { searchParams: Params }) {
  return <main className="page-shell">
    <header>
      <p className="eyebrow">Study report</p>
      <h1 className="page-title">See where your time goes.</h1>
      <p className="mt-3 text-muted-foreground">Choose a course and date range to explore your study sessions.</p>
    </header>
    <Suspense fallback={<p role="status">Loading report…</p>}>
      <Report searchParams={searchParams} />
    </Suspense>
  </main>;
}
