import React, { useState } from "react";
import useTranslation from "../../../../../app/(core)/hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCopyright,
  faImage,
  faUpload,
} from "@fortawesome/free-solid-svg-icons";
import { EditableProps } from "../types";
import { readText } from "../utils";
import { imageDataUrl } from "../../../utils/imageDataUrl";

type ImageSize = "xsmall" | "small" | "medium" | "large" | "full";

interface TheoryImageProps extends EditableProps {
  src: string;
  alt?: string;
  caption?: string;
  size?: ImageSize;
  href?: string;
}

export const TheoryImage: React.FC<TheoryImageProps> = ({
  src,
  alt = "",
  caption,
  size = "medium",
  href,
  isEditing,
  onContentUpdate,
  sectionIndex,
  blockIndex,
}) => {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const [failed, setFailed] = useState(false);

  const update = (field: string, value: string) =>
    onContentUpdate?.(sectionIndex!, blockIndex!, field, value);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      update("src", await imageDataUrl(file));
      setFailed(false);
    } catch {
      setFailed(true);
    }
    input.value = "";
  };

  // Saved when the field is left, like the rest of the editor.
  const field = (name: string, value: string, label: string) => (
    <input
      key={`${name}:${value.slice(0, 200)}`}
      type="text"
      defaultValue={value}
      onBlur={(e) => {
        if (e.target.value !== value) update(name, e.target.value.trim());
      }}
      placeholder={label}
      aria-label={label}
      className="popup-input"
    />
  );

  const handleImageClick = () => {
    if (!isEditing && href) {
      window.open(href, "_blank", "noopener,noreferrer");
    }
  };

  const sourceHostname = (() => {
    if (!href) return "";
    try {
      return new URL(href).hostname;
    } catch {
      return href;
    }
  })();

  return (
    <figure
      className={`theory-image-container size-${isEditing ? "full" : size} ${isCompleted ? "notranslate" : ""}`}
    >
      {isEditing && (
        <div className="image-editor">
          <label className="ph-btn ph-btn--ghost">
            <FontAwesomeIcon icon={faUpload} /> {t("Upload an image")}
            <input
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="visually-hidden"
            />
          </label>
          <select
            value={size}
            onChange={(e) => update("size", e.target.value)}
            aria-label={t("Image size")}
            className="editor-select"
          >
            <option value="xsmall">{t("Extra Small")}</option>
            <option value="small">{t("Small")}</option>
            <option value="medium">{t("Medium")}</option>
            <option value="large">{t("Large")}</option>
            <option value="full">{t("Full")}</option>
          </select>
          {/* An uploaded picture is a data URL: nothing to read or edit. */}
          {field(
            "src",
            src.startsWith("data:") ? "" : src,
            t("or paste the address of an image")
          )}
          {field("alt", alt, t("Describe it for those who cannot see it"))}
          {field(
            "href",
            href ?? "",
            t("Link to the source, if it is not yours")
          )}
          {failed && (
            <p className="popup-alert popup-alert--error" role="alert">
              {t("This file could not be read. Try another image.")}
            </p>
          )}
        </div>
      )}

      <div
        className={`image-wrapper ${isEditing ? `size-${size}` : href ? "is-link" : ""}`}
        onClick={handleImageClick}
      >
        {/* Blog articles use arbitrary external/redirecting sources, so render
            them directly instead of routing through next/image validation. */}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={t(alt ?? "")} loading="lazy" decoding="async" />
        ) : (
          <div className="image-empty">
            <FontAwesomeIcon icon={faImage} />
          </div>
        )}

        {href && (
          <div className="copyright-badge">
            <FontAwesomeIcon icon={faCopyright} className="badge-icon" />
            <span className="badge-text">{sourceHostname}</span>
          </div>
        )}
      </div>

      {(caption || isEditing) && (
        <figcaption
          contentEditable={isEditing}
          suppressContentEditableWarning={true}
          onBlur={(e) => update("caption", readText(e.currentTarget))}
          data-placeholder={t("Write a caption...")}
          className="image-caption"
        >
          {isEditing ? caption : t(caption ?? "")}
        </figcaption>
      )}
    </figure>
  );
};
