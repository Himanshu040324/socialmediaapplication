import ReportedItem from "@/components/reports/ReportedItem";

// `reports` comes from getOpenReports. `onRemoved(id, true)` is called after a
// post or comment is removed.
export default function ReportList({ reports, onRemoved }) {
  const { items, total } = reports;

  if (items.length === 0) {
    return <p className="text-xs text-mv-muted">There are no open reports.</p>;
  }

  return (
    <>
      {total > items.length && (
        <p className="text-xs text-mv-muted">
          Showing the {items.length} most reported of {total}.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <ReportedItem
            key={`${item.type}-${item.id}`}
            item={item}
            onRemoved={onRemoved}
          />
        ))}
      </ul>
    </>
  );
}
