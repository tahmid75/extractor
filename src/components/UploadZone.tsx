"use client";

import { useCallback, useRef, useState } from "react";

interface UploadZoneProps {
  multiple?: boolean;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
}

export function UploadZone({ multiple = false, disabled, onFilesSelected }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const files = Array.from(fileList);
      onFilesSelected(multiple ? files : [files[0]]);
    },
    [multiple, onFilesSelected]
  );

  return (
    <div
      className={`upload-zone card ${dragging ? "dragging" : ""}`}
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
        multiple={multiple}
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
      />
      <strong>{multiple ? "Drop documents here" : "Drop a document here"}</strong>
      <p>PDF, DOCX, PNG, JPEG, or WebP — up to 50 MB each</p>
      <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: "1rem" }}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) inputRef.current?.click();
        }}
      >
        Browse files
      </button>
    </div>
  );
}
