import { cropLabel } from '../lib/cropLabel';
import { useLanguage } from '../hooks/useLanguage';
import { Clock3, ScanLine } from 'lucide-react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { useT, type StringKey } from '../lib/strings';

interface StagedLoaderProps {
  crop: string;
  preview: string;
  currentStep: number;
  isSlow: boolean;
  onTryAgain: () => void;
}

const steps: StringKey[] = [
  'loader.step1',
  'loader.step2',
  'loader.step3',
  'loader.step4',
];

export function StagedLoader({ crop, preview, currentStep, isSlow, onTryAgain }: StagedLoaderProps) {
  const t = useT();
  const { language } = useLanguage();
  return (
    <div className="analysis-progress mx-auto w-full max-w-2xl">
      <Card className="space-y-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <ScanLine size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 tabIndex={-1} className="text-xl font-bold text-ink">{t('loader.analyzing', { crop: cropLabel(crop, language.id) })}</h1>
            <p className="mt-1 text-sm text-muted">{t('loader.copy')}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-sunken">
            <img
              src={preview}
              alt={t('loader.photoAlt', { crop: cropLabel(crop, language.id) })}
              className="themed-photo absolute inset-0 h-full w-full object-contain"
            />
            <span
              className="agrin-scanline absolute inset-x-0 h-[2px] bg-primary/80"
              aria-hidden
            />
            <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-xs font-semibold text-ink">
              {cropLabel(crop, language.id)}
            </span>
          </div>

          <ol className="space-y-2.5" aria-label={t('loader.progress')} aria-live="polite">
            {steps.map((label, index) => {
              const isActive = index === currentStep;
              const isDone = index < currentStep;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-3 rounded-control px-4 py-3 transition-colors duration-300 ${
                    isActive ? 'bg-primary-soft' : isDone ? 'text-primary' : 'text-muted'
                  }`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-300 ${
                      isDone || isActive
                        ? 'bg-primary text-on-primary'
                        : 'bg-sunken text-muted'
                    }`}
                  >
                    {isDone ? '✓' : index + 1}
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      isActive ? 'text-ink' : 'text-muted'
                    }`}
                  >
                    {t(label)}
                  </span>
                  {isActive && (
                    <span
                      className="ml-auto h-2 w-2 animate-pulse rounded-full bg-primary"
                      aria-hidden
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {isSlow && (
          <div
            className="flex flex-col gap-3 rounded-control border border-accent/40 bg-accent-soft p-4 sm:flex-row sm:items-center sm:justify-between"
            role="status"
          >
            <p className="flex items-start gap-2.5 text-sm leading-relaxed text-[#6b4f10]">
              <Clock3 size={18} className="mt-0.5 shrink-0" aria-hidden />
              {t('loader.slow')}
            </p>
            <Button variant="secondary" size="md" onClick={onTryAgain} className="shrink-0">
              {t('common.tryAgain')}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}