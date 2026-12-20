export function SupabaseNotice() {
  return (
    <div className="card mt-8 max-w-xl border-gold-500/40 bg-gold-100/50 p-8">
      <h2 className="font-display text-xl font-bold text-navy-950">Database not configured</h2>
      <p className="mt-2 text-sm leading-relaxed text-navy-800">
        Member features need Supabase. Add these to <code>.env.local</code>:
      </p>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-navy-950 p-4 text-xs text-gold-200">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...`}
      </pre>
      <p className="mt-3 text-sm text-navy-800">
        Then run <code>supabase/schema.sql</code> in your project&apos;s SQL editor.
      </p>
    </div>
  );
}
