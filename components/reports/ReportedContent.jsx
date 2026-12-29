// The copy of a reported post or comment that was saved with the report. `html` has
// to be sanitized already. The address of a link post is only shown as text, because
// it may not be safe to open.
export default function ReportedContent({ title, html, text, imageUrl, linkUrl }) {
  return (
    <div className="max-h-48 overflow-y-auto rounded-lg border border-mv-border bg-mv-surface px-3 py-2 text-sm text-mv-muted break-words">
      {title && <p className="font-semibold text-mv-text">{title}</p>}
      {html && (
        <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: html }} />
      )}
      {text && <p className="whitespace-pre-wrap">{text}</p>}
      {linkUrl && <p className="text-xs">Link: {linkUrl}</p>}
      {imageUrl && (
        <a
          href={imageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-mv-accent hover:text-mv-text transition-colors"
        >
          View image
        </a>
      )}
    </div>
  );
}
