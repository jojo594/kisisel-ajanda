/**
 * Metinde aranan kelimeyi <mark> ile vurgular (büyük/küçük harf duyarsız, Türkçe kurallarıyla).
 * Türkçe küçültme metnin uzunluğunu değiştirirse güvenli tarafta kalıp vurgulamaz.
 */
export function Highlight({ text, query }: { text: string; query?: string | null }) {
  const q = query?.trim();
  if (!q) return <>{text}</>;
  const lowerText = text.toLocaleLowerCase("tr");
  const lowerQ = q.toLocaleLowerCase("tr");
  if (lowerText.length !== text.length || !lowerQ) return <>{text}</>;

  const parts: React.ReactNode[] = [];
  let from = 0;
  let idx = lowerText.indexOf(lowerQ, from);
  while (idx !== -1) {
    if (idx > from) parts.push(text.slice(from, idx));
    parts.push(
      <mark key={idx} className="rounded-sm bg-yellow-200/80 px-0.5 text-foreground dark:bg-yellow-500/40">
        {text.slice(idx, idx + lowerQ.length)}
      </mark>,
    );
    from = idx + lowerQ.length;
    idx = lowerText.indexOf(lowerQ, from);
  }
  if (from < text.length) parts.push(text.slice(from));
  return <>{parts}</>;
}
