import type { StringKey } from './strings';

export type HealthState = 'healthy' | 'concern' | 'unrecognized';

export const HEALTH_STATE_META: Record<
  HealthState,
  { dot: string; text: string }
> = {
  healthy: { dot: 'bg-primary', text: 'text-primary' },
  concern: { dot: 'bg-accent', text: 'text-[#7a5a12]' },
  unrecognized: { dot: 'bg-muted', text: 'text-muted' },
};

export const HEALTH_STATE_LABEL: Record<HealthState, StringKey> = {
  healthy: 'healthLabel.healthy',
  concern: 'healthLabel.concern',
  unrecognized: 'healthLabel.unrecognized',
};

export function healthState(disease?: string | null): HealthState | null {
  if (!disease) return null;
  const d = disease.trim().toLowerCase().replace(/[.,!?।\s]+$/, '');
  if (d === 'healthy') return 'healthy';
  if (d === 'unrecognized' || d.includes('unrecognized')) return 'unrecognized';
  return 'concern';
}

export function confidenceTone(confidence?: string | null) {
  switch (confidence) {
    case 'High':
      return 'soft' as const;
    case 'Medium':
      return 'warn' as const;
    case 'Low':
      return 'danger' as const;
    default:
      return 'neutral' as const;
  }
}
