// The same list as the `reason` check in
// supabase/migrations/20261229131001_reports.sql.
export const REPORT_REASONS = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "hate", label: "Hate" },
  { value: "sexual", label: "Sexual content" },
  { value: "violence", label: "Violence" },
  { value: "personal_info", label: "Personal information" },
  { value: "other", label: "Other" },
];

export function isReportReason(value) {
  return REPORT_REASONS.some((reason) => reason.value === value);
}
