import { useRef } from "react";
import useTranslation from "../../hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUpload } from "@fortawesome/free-solid-svg-icons";

export default function UploadButton({ onLoad }) {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (onLoad) onLoad(parsed);
      } catch (err) {
        alert(t("Error: JSON file is not valid."));
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className={isCompleted ? "notranslate" : ""}>
      <button
        type="button"
        className="ph-btn ph-btn--quiet"
        onClick={() => fileInputRef.current.click()}
      >
        <FontAwesomeIcon icon={faUpload} fixedWidth />
        <span>{t("Load values from a file")}</span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={handleFileChange}
      />
    </div>
  );
}
