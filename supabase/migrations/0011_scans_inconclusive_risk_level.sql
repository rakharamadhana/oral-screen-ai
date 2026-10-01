-- Adds 'Inconclusive' to the allowed scan risk levels. Scans whose top-class
-- confidence is below the app's MIN_CONFIDENCE (0.9) are stored as
-- 'Inconclusive' instead of a guessed class, and are never mapped to normal.

alter table public.scans drop constraint if exists scans_risk_level_check;

alter table public.scans
  add constraint scans_risk_level_check check (
    risk_level in (
      -- legacy binary values, kept valid only for pre-existing rows
      'Rujukan', 'TidakRujukan',
      -- current values
      'MulutNormal', 'Sariawan', 'KelainanMulut', 'KankerMulut', 'Inconclusive'
    )
  );
