import { CheckCircle2, AlertTriangle, AlertCircle, ShieldAlert, HelpCircle } from 'lucide-react';
import type { RiskLevel } from '../../lib/risk';
import { riskChipClasses } from '../../lib/risk';

const ICON = {
  MulutNormal: CheckCircle2,
  Sariawan: AlertCircle,
  KelainanMulut: AlertTriangle,
  KankerMulut: ShieldAlert,
  Inconclusive: HelpCircle,
} as const;

const COLOR: Record<RiskLevel, string> = {
  MulutNormal: '#006b2d',
  Sariawan: '#f9a825',
  KelainanMulut: '#ef6c00',
  KankerMulut: '#ba1a1a',
  Inconclusive: '#5f6368',
};

const DOT: Record<RiskLevel, string> = {
  MulutNormal: 'bg-tertiary',
  Sariawan: 'bg-tertiary-container',
  KelainanMulut: 'bg-secondary',
  KankerMulut: 'bg-error',
  Inconclusive: 'bg-outline',
};

const LABEL: Record<RiskLevel, { id: string; en: string }> = {
  MulutNormal: { id: 'Mulut Normal', en: 'Mulut Normal' },
  Sariawan: { id: 'Diduga Sariawan', en: 'Diduga Sariawan' },
  KelainanMulut: { id: 'Diduga Kelainan Mulut', en: 'Diduga Kelainan Mulut' },
  KankerMulut: { id: 'Diduga Kanker Mulut', en: 'Diduga Kanker Mulut' },
  Inconclusive: { id: 'Hasil Tidak Pasti', en: 'Inconclusive' },
};

/** Small referral-status chip used in tables / history rows. */
export function RiskBadge({ level, variant = 'id' }: { level: RiskLevel; variant?: 'id' | 'en' }) {
  const text = variant === 'en' ? LABEL[level].en : LABEL[level].id;
  return (
    <span
      className={`inline-flex items-center gap-base rounded-full px-sm py-xs text-label-md font-semibold ${riskChipClasses(
        level,
      )}`}
    >
      <span className={`w-2 h-2 rounded-full ${DOT[level]}`} />
      {text}
    </span>
  );
}

export function RiskIcon({ level, size = 20 }: { level: RiskLevel; size?: number }) {
  const Icon = ICON[level];
  return <Icon size={size} style={{ color: COLOR[level] }} />;
}
