import ManagerPanel from "@/components/ManagerPanel";
import ReportList from "@/components/reports/ReportList";

// The moderators' list of open reports in the community.
export default function ReportsPanel({ reports, onRemoved }) {
  return (
    <ManagerPanel
      label={`Reports (${reports.total})`}
      title="Reported in this community"
      icon={
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            d="M2.5 11V1.5h7L8 4l1.5 2.5h-7"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      }
    >
      <ReportList reports={reports} onRemoved={onRemoved} />
    </ManagerPanel>
  );
}
