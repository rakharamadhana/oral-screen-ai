// Maps the model's predicted class to an app-level triage verdict across 4
// oral conditions: Mulut Normal, Sariawan, Kelainan Mulut, Kanker Mulut.
//
// The model has no single scalar decision threshold anymore (that only made
// sense for the old binary referral/no-referral model) -- the predicted class
// is simply argmax(softmax(logits)), already resolved by inference.ts. This
// module only maps that resolved class to UI copy/color and, for stored scans
// (which persist the resolved class, not raw probabilities), reconstructs the
// same RiskResult shape without re-running any classification.

import type { InferenceOutput } from './inference';

export type RiskLevel = 'MulutNormal' | 'Sariawan' | 'KelainanMulut' | 'KankerMulut' | 'Inconclusive';

/**
 * Minimum top-class confidence for the app to commit to a class. Below this the
 * result is "Inconclusive" (retake / see a dentist) rather than a guess -- it is
 * never downgraded to Normal, since low confidence often means an atypical
 * lesion or a poor photo.
 */
export const MIN_CONFIDENCE = 0.7;

/** Maps a raw model class name (from model_config.json) to an app-level RiskLevel. */
const CLASS_NAME_TO_LEVEL: Record<string, RiskLevel> = {
  'SUSPECT MULUT NORMAL': 'MulutNormal',
  'SUSPECT SARIAWAN': 'Sariawan',
  'SUSPECT KELAINAN MULUT': 'KelainanMulut',
  'SUSPECT KANKER MULUT': 'KankerMulut',
};

/**
 * Falls back to the most severe level (KankerMulut) for an unrecognised class
 * name -- e.g. a config from a future retrain adds a class this build doesn't
 * know about yet. Silently mapping to "normal" would be the dangerous
 * direction to fail in; escalating to "needs attention" is the safe one.
 */
export function classNameToRiskLevel(className: string): RiskLevel {
  return CLASS_NAME_TO_LEVEL[className] ?? 'KelainanMulut';
}

export interface RiskResult {
  level: RiskLevel;
  /** Confidence of the predicted class, 0..1. */
  probability: number;
  /** Hex color for badges / left-border status cards. */
  color: string;
  /** Exact uppercase suspect category name. */
  suspectCategory: string;
  /** English suspect category label. */
  suspectCategoryEn: string;
  /** Short Indonesian status label. */
  label: string;
  /** English status label. */
  labelEn: string;
  /** Longer advice copy for the result screen (Indonesian). */
  advice: string;
  /** English advice copy. */
  adviceEn: string;
}

const COPY: Record<RiskLevel, Omit<RiskResult, 'level' | 'probability'>> = {
  MulutNormal: {
    color: '#006b2d',
    suspectCategory: 'MUKOSA MULUT NORMAL',
    suspectCategoryEn: 'NORMAL ORAL MUCOSA',
    label: 'Mukosa Mulut Normal',
    labelEn: 'Normal Oral Mucosa',
    advice:
      'Tidak ditemukan ciri kelainan pada citra Anda. Tetap lakukan pemeriksaan rutin, dan periksakan bila ada nyeri, pendarahan, atau luka yang tak sembuh dalam 2 minggu.',
    adviceEn:
      'No abnormal features were found in your image. Keep up routine checks, and see a professional if you have pain, bleeding, or a sore that does not heal within 2 weeks.',
  },
  Sariawan: {
    color: '#f9a825',
    suspectCategory: 'SUSPECT LESI ORAL NON OPMD',
    suspectCategoryEn: 'SUSPECT NON-OPMD ORAL LESION',
    label: 'Suspect Lesi Oral Non OPMD',
    labelEn: 'Suspected Non-OPMD Oral Lesion',
    advice:
      'Foto menunjukkan pola lesi oral yang bukan OPMD, misalnya sariawan (ulkus aftosa), umumnya jinak dan sembuh sendiri dalam 1-2 minggu. Periksakan ke dokter gigi bila tidak membaik atau sering kambuh.',
    adviceEn:
      'The image shows a pattern of an oral lesion that is not an OPMD, such as a canker sore, usually benign and self-healing within 1-2 weeks. See a dentist if it does not improve or recurs often.',
  },
  KelainanMulut: {
    color: '#ef6c00',
    suspectCategory: 'SUSPECT OPMD',
    suspectCategoryEn: 'SUSPECT OPMD',
    label: 'Suspect OPMD',
    labelEn: 'Suspected OPMD',
    advice:
      'Foto menunjukkan pola yang menyerupai OPMD (Oral Potentially Malignant Disorders), yaitu kelainan mukosa mulut yang berpotensi menjadi ganas dan sebaiknya diperiksa oleh dokter gigi. Hasil ini merupakan deteksi dini, bukan diagnosis akhir.',
    adviceEn:
      'The image shows a pattern resembling an OPMD (Oral Potentially Malignant Disorder), an oral mucosal change with malignant potential that should be examined by a dentist. This result is early detection, not a final diagnosis.',
  },
  KankerMulut: {
    color: '#ba1a1a',
    suspectCategory: 'SUSPECT ORAL CANCER',
    suspectCategoryEn: 'SUSPECT ORAL CANCER',
    label: 'Suspect Oral Cancer',
    labelEn: 'Suspected Oral Cancer',
    advice:
      'Foto menunjukkan gejala yang sebaiknya SEGERA diperiksa oleh dokter gigi spesialis penyakit mulut. Hasil ini merupakan deteksi dini, bukan diagnosis akhir.',
    adviceEn:
      'The image shows features that should be examined URGENTLY by a specialist in oral medicine. This result is early detection, not a final diagnosis.',
  },
  Inconclusive: {
    color: '#5f6368',
    suspectCategory: 'HASIL TIDAK PASTI',
    suspectCategoryEn: 'INCONCLUSIVE RESULT',
    label: 'Hasil Tidak Pasti',
    labelEn: 'Inconclusive',
    advice:
      'AI tidak cukup yakin untuk menentukan kondisi dari foto ini. Ini bukan berarti mulut Anda normal. Coba ambil ulang foto dengan pencahayaan lebih baik dan fokus jelas, atau periksakan ke dokter gigi.',
    adviceEn:
      'The AI is not confident enough to determine a condition from this photo. This does not mean your mouth is normal. Try retaking the photo with better lighting and sharper focus, or see a dentist.',
  },
};

/** Builds a RiskResult for an already-resolved level (e.g. a stored scan). */
export function riskResultForLevel(level: RiskLevel, probability = 0): RiskResult {
  return { level, probability, ...COPY[level] };
}

/** Builds a RiskResult straight from a fresh inference output. */
export function classifyFromOutput(output: InferenceOutput): RiskResult {
  const probability = output.probs[output.predictedIndex];
  const level: RiskLevel =
    probability < MIN_CONFIDENCE ? 'Inconclusive' : classNameToRiskLevel(output.predictedClassName);
  return riskResultForLevel(level, probability);
}

export interface ReferralStatus {
  needsReferral: boolean;
  color: string;
  label: string;
  labelEn: string;
  advice: string;
  adviceEn: string;
}

/**
 * Collapses the 4-class result into the binary referral message shown on the
 * scan-result screen: KelainanMulut/KankerMulut never surface their specific
 * class name to the user there, just that a dentist visit is advised.
 * Sariawan/MulutNormal stay two of the four classes internally (history,
 * analytics, DB) but read the same "no referral needed" on that screen.
 */
export function referralStatus(level: RiskLevel): ReferralStatus {
  if (level === 'Inconclusive') {
    const c = COPY.Inconclusive;
    return {
      needsReferral: true,
      color: c.color,
      label: 'Hasil Tidak Pasti',
      labelEn: 'Inconclusive',
      advice: c.advice,
      adviceEn: c.adviceEn,
    };
  }
  const needsReferral = level === 'KelainanMulut' || level === 'KankerMulut';
  return needsReferral
    ? {
        needsReferral: true,
        color: '#ba1a1a',
        label: 'Perlu Rujukan',
        labelEn: 'Referral Needed',
        advice:
          'Foto Anda menunjukkan pola yang sebaiknya diperiksa langsung oleh dokter gigi untuk pemeriksaan lebih lanjut. Hasil ini merupakan deteksi dini, bukan diagnosis akhir.',
        adviceEn:
          'Your photo shows a pattern that should be examined directly by a dentist for further evaluation. This result is early detection, not a final diagnosis.',
      }
    : {
        needsReferral: false,
        color: '#006b2d',
        label: 'Tidak Perlu Rujukan',
        labelEn: 'No Referral Needed',
        advice:
          'Tidak ditemukan ciri yang memerlukan rujukan segera pada citra Anda. Tetap lakukan pemeriksaan rutin, dan periksakan bila ada nyeri, pendarahan, atau luka yang tak sembuh dalam 2 minggu.',
        adviceEn:
          'No features requiring immediate referral were found in your image. Keep up routine checks, and see a professional if you have pain, bleeding, or a sore that does not heal within 2 weeks.',
      };
}

/** Style helper for referral chips/badges used across Riwayat + Beranda. */
export function riskChipClasses(level: RiskLevel): string {
  switch (level) {
    case 'KankerMulut':
      return 'bg-error-container text-on-error-container';
    case 'KelainanMulut':
      return 'bg-secondary-container text-on-secondary-container';
    case 'Sariawan':
      return 'bg-tertiary-container text-on-tertiary-container';
    case 'MulutNormal':
      return 'bg-tertiary-fixed/40 text-tertiary';
    case 'Inconclusive':
      return 'bg-surface-container-high text-on-surface-variant';
  }
}
