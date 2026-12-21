export function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg className="mark" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="10" fill="#193e30" /><path fill="#ddf58c" d="M6 8Q16 8 16 19Q6 19 6 8M17 16Q17 5 27 5Q27 16 17 16M17 26Q17 16 27 16Q27 26 17 26M6 19Q16 19 16 26Q6 26 6 19"/></svg>
      <span className="text-2xl font-extrabold tracking-tight text-ink">AgriX</span>
    </span>
  );
}