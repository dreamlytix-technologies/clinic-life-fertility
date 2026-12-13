'use client';

import { useRouter } from 'next/navigation';

/** Period dropdown: picking an option loads it at once. */
export function RangeSelect({ basePath, preset, options }: { basePath: string; preset: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  return (
    <>
      <label htmlFor="range" className="sr-only">
        Period
      </label>
      <select
        id="range"
        value={preset}
        onChange={(e) => router.push(`${basePath}?range=${e.target.value}`)}
        className="field !min-h-10 !w-auto min-w-[11rem] !py-1.5 !text-[0.88rem]"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </>
  );
}
