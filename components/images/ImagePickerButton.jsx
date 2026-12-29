"use client";

import { useRef } from "react";
import { ACCEPTED_TYPES } from "@/lib/images/rules";

// A button that lets someone choose a picture on their device.
export default function ImagePickerButton({ onChoose, disabled, className, children }) {
  const inputRef = useRef(null);

  function handleChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    onChoose(file);
    // Without this, choosing the same file again would do nothing.
    event.target.value = "";
  }

  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current.click()}
        disabled={disabled}
        className={className}
      >
        {children}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        className="hidden"
        onChange={handleChange}
      />
    </>
  );
}
