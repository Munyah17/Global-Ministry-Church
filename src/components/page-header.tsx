export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-navy-950 text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(60% 80% at 80% 20%, rgba(226,160,32,0.35), transparent), radial-gradient(50% 60% at 10% 90%, rgba(86,121,230,0.45), transparent)",
        }}
      />
      <div className="container-site relative py-16 sm:py-24">
        <p className="eyebrow !text-gold-400">{eyebrow}</p>
        <h1 className="font-display mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          {title}
        </h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-white/75">{intro}</p>}
      </div>
    </section>
  );
}
