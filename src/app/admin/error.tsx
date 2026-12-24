"use client";

import Link from "next/link";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container-site flex min-h-[50vh] items-center justify-center py-20">
      <div className="card max-w-lg p-8 text-center">
        <p className="eyebrow">Admin action failed</p>
        <h1 className="font-display mt-3 text-3xl font-bold text-navy-950">Something didn&apos;t save</h1>
        <p className="mt-3 text-sm leading-relaxed text-navy-700/80">
          The change was not completed. Please go back, check the fields and try again. If this
          keeps happening, send the reference below to the website administrator.
        </p>
        {error.digest && (
          <p className="mt-4 rounded-xl bg-navy-50 px-4 py-2 font-mono text-xs text-navy-700">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">Try again</button>
          <Link href="/admin" className="btn-outline">Admin dashboard</Link>
        </div>
      </div>
    </div>
  );
}
