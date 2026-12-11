import { Avatar } from "@/components/ui/Avatar";

export function TypingIndicator({
  names,
  peerName,
  peerUsername,
  avatarUrl,
}: {
  names: string[];
  peerName?: string;
  peerUsername?: string;
  avatarUrl?: string | null;
}) {
  if (names.length === 0) return null;
  const label =
    names.length > 1
      ? `${names.slice(0, 2).join(" and ")} are typing`
      : `${names[0]} is typing`;

  return (
    <div className="flex items-end gap-2" aria-live="polite">
      <Avatar
        name={peerName ?? names[0] ?? "Someone"}
        username={peerUsername}
        src={avatarUrl}
        size="xs"
      />
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-surface-2 px-3.5 py-2.5">
        <span className="sr-only">{label}</span>
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            aria-hidden="true"
            className="animate-typing-dot h-1.5 w-1.5 rounded-full bg-muted"
            style={{ animationDelay: `${dot * 160}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
