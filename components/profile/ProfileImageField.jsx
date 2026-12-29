import Spinner from "@/components/Spinner";
import ImagePickerButton from "@/components/images/ImagePickerButton";
import { getLimitText } from "@/lib/images/rules";

function UploadIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
      <path d="M7 1v8M3 5l4-4 4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M1 11h12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

// The avatar or banner in the profile form. `choice` comes from useImageChoice,
// `currentUrl` is the picture that the profile has now, and `previewClass` is the
// shape to show it in.
export default function ProfileImageField({ label, currentUrl, choice, previewClass }) {
  const { place, previewUrl, error, isOpening, choose } = choice;
  const shownUrl = previewUrl || currentUrl;

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-mv-muted">{label}</p>

      {shownUrl && (
        <div className={`overflow-hidden border border-mv-border ${previewClass}`}>
          <img src={shownUrl} alt={label} className="w-full h-full object-cover" />
        </div>
      )}

      <ImagePickerButton
        onChoose={choose}
        disabled={isOpening}
        className="flex items-center gap-2 text-xs text-mv-accent border border-mv-border hover:border-mv-primary px-3 py-2 rounded-xl transition-colors disabled:opacity-50"
      >
        {isOpening ? <Spinner size={12} /> : <UploadIcon />}
        {shownUrl ? "Change" : "Upload"} {label}
      </ImagePickerButton>

      <p className="text-xs text-mv-dim">{getLimitText(place)}</p>
      {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
