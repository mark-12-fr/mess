import { formatDateDivider } from "@/lib/utils";

export function DateDivider({ date }: { date: string | Date }) {
  return (
    <div className="my-5 flex items-center gap-3" role="separator">
      <span className="h-px flex-1 bg-line" />
      <span className="rounded-full border border-line bg-surface-2/60 px-3 py-1 text-[9.5px] font-semibold tracking-[0.08em] text-faint uppercase">
        {formatDateDivider(date)}
      </span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
