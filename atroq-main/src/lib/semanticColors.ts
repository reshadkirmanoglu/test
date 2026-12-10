export type PerformanceTier = 'good' | 'medium' | 'poor';

export function getPerformanceTier(percentage: number): PerformanceTier {
  if (percentage >= 75) return 'good';
  if (percentage >= 50) return 'medium';
  return 'poor';
}

export function getPerformancePalette(percentage: number) {
  const tier = getPerformanceTier(percentage);
  if (tier === 'good') {
    return {
      tier,
      label: 'Yüksək',
      hex: '#10B981',
      card: 'bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 dark:from-emerald-950/45 dark:via-slate-900 dark:to-teal-950/30 border-emerald-200/80 dark:border-emerald-800/60',
      badge: 'bg-emerald-100/90 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30',
      bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
      text: 'text-emerald-700 dark:text-emerald-300',
      ring: 'text-emerald-500 dark:text-emerald-400',
      iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    };
  }
  if (tier === 'medium') {
    return {
      tier,
      label: 'Orta',
      hex: '#F59E0B',
      card: 'bg-gradient-to-br from-amber-50/90 via-white to-orange-50/60 dark:from-amber-950/45 dark:via-slate-900 dark:to-orange-950/30 border-amber-200/80 dark:border-amber-800/60',
      badge: 'bg-amber-100/90 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
      bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
      text: 'text-amber-700 dark:text-amber-300',
      ring: 'text-amber-500 dark:text-amber-400',
      iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    };
  }
  return {
    tier,
    label: 'Zəif',
    hex: '#F43F5E',
    card: 'bg-gradient-to-br from-rose-50/90 via-white to-red-50/60 dark:from-rose-950/45 dark:via-slate-900 dark:to-red-950/30 border-rose-200/80 dark:border-rose-800/60',
    badge: 'bg-rose-100/90 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
    bar: 'bg-gradient-to-r from-rose-500 to-red-500',
    text: 'text-rose-700 dark:text-rose-300',
    ring: 'text-rose-500 dark:text-rose-400',
    iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  };
}
