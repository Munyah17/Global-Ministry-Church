import Link from "next/link";

export function FilterPills({
  base,
  param = "f",
  current,
  options,
}: {
  base: string;
  param?: string;
  current: string;
  options: [value: string, label: string][];
}) {
  const [path, hash] = base.split("#");
  const href = (key: string) =>
    `${path}${key === "all" ? "" : `?${param}=${key}`}${hash ? `#${hash}` : ""}`;

  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([key, label]) => (
        <Link
          key={key}
          href={href(key)}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            current === key
              ? "bg-navy-950 text-white"
              : "bg-navy-100 text-navy-700 hover:bg-navy-200"
          }`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}
