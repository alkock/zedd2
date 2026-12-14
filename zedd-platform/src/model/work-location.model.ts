/**
 * A work location zedd found in the user's entries on a platform. `value` is what the platform
 * writes into a time entry; `key` identifies it, `label` is shown in the settings.
 */
export interface WorkLocation {
  key: string
  label: string
  value: unknown
}
