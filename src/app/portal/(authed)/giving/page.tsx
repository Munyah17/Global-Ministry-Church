import { cancelPledge, makePledge } from "@/app/portal/actions";
import { formatDate } from "@/components/post-card";
import { createServerSupabase } from "@/lib/supabase";

export default async function GivingPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: giving }, { data: pledges }] = await Promise.all([
    supabase
      .from("giving")
      .select("*")
      .eq("member_id", user!.id)
      .order("given_at", { ascending: false }),
    supabase
      .from("pledges")
      .select("*")
      .eq("member_id", user!.id)
      .order("created_at", { ascending: false }),
  ]);

  const total = (giving ?? []).reduce((s, g) => s + Number(g.amount), 0);
  const inputCls =
    "w-full rounded-xl border border-navy-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

  return (
    <div className="container-site py-10">
      <h1 className="font-display text-3xl font-bold text-navy-950">Giving</h1>
      <p className="mt-1 text-sm text-navy-700/75">Your giving history and pledges.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* History */}
        <div>
          <div className="card p-6">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-xl font-bold text-navy-950">Giving history</h2>
              <p className="text-sm text-navy-700/75">
                Total: <span className="font-bold text-navy-950">${total.toFixed(2)}</span>
              </p>
            </div>
            {(giving ?? []).length === 0 ? (
              <p className="mt-4 text-sm text-navy-700/75">
                No giving recorded yet. Records are added by the ministry office when you give.
              </p>
            ) : (
              <table className="mt-4 w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-xs uppercase tracking-wider text-navy-700">
                    <th className="py-2 font-semibold">Date</th>
                    <th className="py-2 font-semibold">Method</th>
                    <th className="py-2 font-semibold">Note</th>
                    <th className="py-2 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {(giving ?? []).map((g) => (
                    <tr key={g.id}>
                      <td className="py-2.5">{formatDate(g.given_at)}</td>
                      <td className="py-2.5 capitalize">{g.method}</td>
                      <td className="py-2.5 text-navy-700/80">{g.note || "—"}</td>
                      <td className="py-2.5 text-right font-semibold">${Number(g.amount).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Pledges */}
        <div className="space-y-6">
          <form action={makePledge} className="card p-6">
            <h2 className="font-display text-xl font-bold text-navy-950">Make a pledge</h2>
            <p className="mt-1 text-xs text-navy-700/75">
              Commit to an offering, project or building fund pledge.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                name="amount"
                type="number"
                min={1}
                step="0.01"
                required
                placeholder="Amount (USD)"
                className={inputCls}
              />
              <input name="note" placeholder="Purpose (e.g. Building fund)" className={inputCls} />
            </div>
            <button type="submit" className="btn-primary mt-4">
              Submit Pledge
            </button>
          </form>

          <div className="card p-6">
            <h2 className="font-display text-xl font-bold text-navy-950">My pledges</h2>
            {(pledges ?? []).length === 0 ? (
              <p className="mt-3 text-sm text-navy-700/75">No pledges yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-navy-100">
                {(pledges ?? []).map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-3 text-sm">
                    <div className="flex-1">
                      <p className="font-semibold text-navy-950">${Number(p.amount).toFixed(2)}</p>
                      <p className="text-xs text-navy-700/75">
                        {p.note || "Pledge"} · {formatDate(p.created_at)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        p.status === "open"
                          ? "bg-gold-100 text-gold-700"
                          : p.status === "fulfilled"
                            ? "bg-green-100 text-green-700"
                            : "bg-navy-100 text-navy-600"
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.status === "open" && (
                      <form action={cancelPledge}>
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Cancel
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
