import { useState } from "react";

// The shape of each picture that was on the screen, as width divided by height.
const ratios = new Map();

// The picture of a post in a list. When the Back button shows the list again, the picture has
// its full height before it has loaded, or the browser would scroll to the wrong place.
export default function ListImage({ src, alt }) {
  const [ratio] = useState(() => ratios.get(src));

  // Remembers the shape when the list goes away.
  function rememberRatio(image) {
    return () => {
      if (image.naturalHeight > 0) {
        ratios.set(src, image.naturalWidth / image.naturalHeight);
      }
    };
  }

  return (
    <img
      ref={rememberRatio}
      src={src}
      alt={alt}
      // "auto" means that the picture's own shape counts once it has loaded.
      style={ratio ? { aspectRatio: `auto ${ratio}` } : undefined}
      className="w-full rounded-xl max-h-72 object-cover border border-mv-border mb-2"
    />
  );
}
