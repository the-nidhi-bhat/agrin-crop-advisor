import { Languages } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';

export function LanguageSwitch() {
  const { language, setLanguage } = useLanguage();
  const next = language.id === 'hi' ? 'en' : 'hi';
  return (
    <button type="button" lang={next} onClick={() => setLanguage(next)}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-bold text-primary hover:bg-primary-soft">
      <Languages size={17} aria-hidden />
      {next === 'hi' ? 'हिंदी' : 'English'}
    </button>
  );
}
