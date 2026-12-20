import { CalendarIcon } from "@/components/icons";
import { formatDate } from "@/components/post-card";
import { createServerSupabase } from "@/lib/supabase";

export default async function SermonsPage() {
  const supabase = await createServerSupabase();
  const { data: sermons } = await supabase
    .from("sermons")
    .select("*")
    .order("sermon_date", { ascending: false });

  return (
    <div className="container-site py-10">
      <h1 className="font-display text-3xl font-bold text-navy-950">Sermons</h1>
      <p className="mt-1 text-sm text-navy-700/75">Recent messages and teachings.</p>

      {(sermons ?? []).length === 0 ? (
        <div className="card mt-8 p-10 text-center text-sm text-navy-700/80">
          No sermons posted yet.
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(sermons ?? []).map((s) => (
            <div key={s.id} className="card flex flex-col p-6">
              <p className="inline-flex items-center gap-1.5 text-xs text-navy-700/70">
                <CalendarIcon className="h-3.5 w-3.5" />
                {formatDate(s.sermon_date)}
              </p>
              <h2 className="font-display mt-2 text-lg font-bold text-navy-950">{s.title}</h2>
              {s.preacher && <p className="mt-1 text-sm text-gold-700">{s.preacher}</p>}
              {s.notes && (
                <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-700/85">{s.notes}</p>
              )}
              {s.media_url && (
                <a
                  href={s.media_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline mt-4 !px-4 !py-2 text-xs"
                >
                  Watch / Listen
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
