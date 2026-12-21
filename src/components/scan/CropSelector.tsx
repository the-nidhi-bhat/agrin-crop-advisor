import { Specimen } from './Specimen';
import { cropLabel } from '../../lib/cropLabel';
import { useLanguage } from '../../hooks/useLanguage';
import { Check } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';
import { CROPS } from '../../lib/crops';
import { useT, type StringKey } from '../../lib/strings';

interface CropSelectorProps {
  value: string;
  onChange: (crop: string) => void;
}

export function CropSelector({ value, onChange }: CropSelectorProps) {
  const t = useT();
  const locale = useLanguage().language.id;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const moveFocus = (from: number, diff: number) => {
    const next = (from + diff + CROPS.length) % CROPS.length;
    refs.current[next]?.focus();
    onChange(CROPS[next].name);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        moveFocus(index, 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        moveFocus(index, -1);
        break;
      case 'Home':
        e.preventDefault();
        moveFocus(index, -index);
        break;
      case 'End':
        e.preventDefault();
        moveFocus(index, CROPS.length - 1 - index);
        break;
    }
  };

  return (
    <>
      <div
        role="radiogroup"
        aria-label={t('scan.cropGroup')}
        className="crop-choice grid grid-cols-2 gap-2 sm:grid-cols-5"
      >
        {CROPS.map((crop, index) => {
          const selected = value === crop.name;
          return (
            <button
              key={crop.id}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected || (!value && index === 0) ? 0 : -1}
              onClick={() => onChange(crop.name)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={`relative flex flex-col justify-center gap-0.5 rounded-control border px-3 py-3 text-left transition-colors duration-150 ${
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-surface text-ink hover:bg-sunken'
              }`}
            >
              <Specimen id={crop.id} />
              {selected && (
                <Check
                  size={15}
                  aria-hidden
                  className="absolute right-2.5 top-2.5 text-accent"
                />
              )}
              <span className="pr-3 text-sm font-bold">{cropLabel(crop.name, locale)}</span>
              <span
                className="sr-only"
              >
                {t(`cropTip.${crop.id}` as StringKey)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-muted" aria-live="polite">
        {CROPS.filter(item => item.name === value).map(item => t(`cropTip.${item.id}` as StringKey))}
      </p>
    </>
  );
}