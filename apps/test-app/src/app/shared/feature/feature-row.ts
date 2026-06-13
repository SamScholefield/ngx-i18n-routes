/**
 * A single static row shown on a feature list page. The concrete rows for each
 * feature live in that feature's `*.routes.ts` (passed through route `data`),
 * so the shared list component stays content-agnostic.
 */
export interface FeatureRow {
  /** Stable id — flows through the localized detail URL untouched. */
  id: string;
  /** Human label shown in the row. */
  label: string;
}
