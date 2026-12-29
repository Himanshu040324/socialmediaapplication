"use client";

import { useEffect, useState } from "react";
import { prepareImage } from "@/lib/images/prepareImage";

// The picture that someone chose in a form, checked and ready for uploadImage. It stays
// on their device until they send the form, so changing their mind leaves no file
// behind. `place` is one of the places in rules.js.
export function useImageChoice(place) {
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [isOpening, setIsOpening] = useState(false);

  // The browser keeps the preview in memory until it is told otherwise.
  useEffect(() => () => URL.revokeObjectURL(previewUrl), [previewUrl]);

  // A file that can't be used leaves the earlier choice as it was.
  async function choose(file) {
    setIsOpening(true);
    const result = await prepareImage(file, place);
    setIsOpening(false);

    setError(result.error ?? "");
    if (result.error) return;
    setImage(result.image);
    setPreviewUrl(URL.createObjectURL(result.image.blob));
  }

  function clear() {
    setImage(null);
    setPreviewUrl("");
    setError("");
  }

  return { place, image, previewUrl, error, setError, isOpening, choose, clear };
}
