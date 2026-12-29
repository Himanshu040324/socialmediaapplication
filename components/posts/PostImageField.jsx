import Spinner from "@/components/Spinner";
import ImagePickerButton from "@/components/images/ImagePickerButton";
import { getLimitText } from "@/lib/images/rules";

function Preview({ url, onRemove }) {
  return (
    <div className="relative group rounded-xl overflow-hidden border border-mv-border">
      <img src={url} alt="Preview" className="w-full max-h-72 object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove image"
        className="absolute top-2 right-2 w-7 h-7 bg-black/50 hover:bg-black/70 text-white rounded-lg flex items-center justify-center transition-colors"
      >
        <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
          <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

function ImageIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 14 14" fill="none" className="text-mv-dim">
      <rect x="1.5" y="2.5" width="11" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5" cy="6" r="1" fill="currentColor" />
      <path d="M2 10l3-3 2.5 2.5L10 7l2.5 3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// The image of a new post. `choice` comes from useImageChoice.
export default function PostImageField({ choice }) {
  const { place, previewUrl, error, isOpening, choose, clear } = choice;

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold text-mv-muted">Image</p>
      {previewUrl ? (
        <Preview url={previewUrl} onRemove={clear} />
      ) : (
        <ImagePickerButton
          onChoose={choose}
          disabled={isOpening}
          className={`w-full border-2 border-dashed rounded-xl px-4 py-10 flex flex-col items-center gap-2 transition-colors
            ${error ? "border-red-400/40" : "border-mv-border hover:border-mv-primary/40"}`}
        >
          {isOpening ? (
            <>
              <Spinner size={20} className="text-mv-dim" />
              <span className="text-xs text-mv-dim">Opening…</span>
            </>
          ) : (
            <>
              <ImageIcon />
              <span className="text-xs text-mv-dim">Click to choose an image</span>
              <span className="text-xs text-mv-dim opacity-60">{getLimitText(place)}</span>
            </>
          )}
        </ImagePickerButton>
      )}
      {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
