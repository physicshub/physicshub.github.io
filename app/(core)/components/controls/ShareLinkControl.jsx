// app/components/controls/ShareLinkControl.jsx
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import useTranslation from "../../hooks/useTranslation.ts";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowUpFromBracket,
  faDownload,
  faChalkboardUser,
  faCheck,
  faCopy,
  faQrcode,
  faShare,
} from "@fortawesome/free-solid-svg-icons";
import {
  faFacebook,
  faXTwitter,
  faLinkedin,
  faWhatsapp,
  faTelegram,
  faReddit,
} from "@fortawesome/free-brands-svg-icons";
import Popup from "../Popup";
import {
  buildSimulationUrl,
  simIdFromPath,
} from "../../utils/simulationUrl.js";
import { canShare, share } from "../../utils/share.ts";
import { track } from "../../utils/track.ts";

export default function ShareLinkControl({
  simulation,
  inputs,
  initialInputs = {},
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState(null); // a picture: shown in place of the rest
  const qrTile = useRef(null);
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;
  const DEFAULT_SHARE_MESSAGE = `${t("Check out this simulation on PhysicsHub, it's")} ${simulation}! `;

  // Only the inputs that differ from their defaults end up in the link.
  const url = useMemo(
    () => buildSimulationUrl(simulation, inputs, initialInputs),
    [simulation, inputs, initialInputs]
  );

  // Drawn on request: the library is only loaded then.
  const showQr = async () => {
    const { default: qrcode } = await import("qrcode-generator");
    const code = qrcode(0, "M");
    code.addData(url);
    code.make();
    setQr(code.createDataURL(8, 32));
  };
  // Never the code of an older link.
  useEffect(() => setQr(null), [url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleOpen = () => {
    setCopied(false);
    setQr(null);
    setOpen(true);
    copy();
    track("share", { simulation: simIdFromPath(simulation) });
  };

  const hideQr = () => {
    setQr(null);
    requestAnimationFrame(() => qrTile.current?.focus());
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedMessage = encodeURIComponent(DEFAULT_SHARE_MESSAGE);
  const shareLinks = [
    {
      name: "Classroom",
      icon: faChalkboardUser,
      href: `https://classroom.google.com/share?url=${encodedUrl}`,
    },
    {
      name: "WhatsApp",
      icon: faWhatsapp,
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(DEFAULT_SHARE_MESSAGE + " " + url)}`,
    },
    {
      name: "Telegram",
      icon: faTelegram,
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedMessage}`,
    },
    {
      name: "X",
      icon: faXTwitter,
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedMessage}`,
    },
    {
      name: "Facebook",
      icon: faFacebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      name: "LinkedIn",
      icon: faLinkedin,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      name: "Reddit",
      icon: faReddit,
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedMessage}`,
    },
  ];

  return (
    <div className={isCompleted ? "notranslate" : ""}>
      <button
        type="button"
        onClick={handleOpen}
        className="ph-btn ph-btn--quiet"
        title={t("Copy shareable link to clipboard")}
      >
        <FontAwesomeIcon icon={faShare} fixedWidth />
        <span>{t("Share")}</span>
      </button>

      <Popup
        isOpen={open}
        onClose={() => setOpen(false)}
        icon={faShare}
        popupContent={{
          title: qr
            ? /* i18n */ "Scan to open the simulation"
            : copied
              ? /* i18n */ "Link copied!"
              : /* i18n */ "Share this simulation",
          description:
            /* i18n */ "The link opens the simulation with the parameters you set.",
          buttons: qr ? [{ label: /* i18n */ "Back", onClick: hideQr }] : [],
        }}
      >
        {qr ? (
          <div className="share-qr">
            {/* A data URL: there is nothing for next/image to optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={t("QR code that opens this simulation")} />
            <a
              className="ph-btn ph-btn--primary"
              href={qr}
              download={`physicshub-${simIdFromPath(simulation)}.gif`}
            >
              <FontAwesomeIcon icon={faDownload} />
              {t("Download")}
            </a>
          </div>
        ) : (
          <div className="popup-stack">
            <div className="popup-field">
              <span className="popup-label" id="share-link-label">
                {t("Link")}
              </span>
              <div className="popup-inline">
                <input
                  className="popup-input"
                  type="text"
                  readOnly
                  value={url}
                  aria-labelledby="share-link-label"
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  className={`ph-btn ph-btn--${copied ? "ghost" : "primary"} popup__action`}
                  onClick={copy}
                >
                  <FontAwesomeIcon icon={copied ? faCheck : faCopy} />
                  {copied ? t("Copied") : t("Copy")}
                </button>
              </div>
              {/* The dialog opens after mount, so this can ask the browser. */}
              {canShare() ? (
                <button
                  type="button"
                  className="ph-btn ph-btn--ghost share-native"
                  onClick={() => share(DEFAULT_SHARE_MESSAGE.trim(), url)}
                >
                  <FontAwesomeIcon icon={faArrowUpFromBracket} />
                  {t("Send with…")}
                </button>
              ) : null}
            </div>

            <div className="popup-field">
              <span className="popup-label">{t("Send to")}</span>
              <ul className="share-grid">
                <li>
                  <button
                    ref={qrTile}
                    type="button"
                    className="share-grid__item"
                    onClick={showQr}
                  >
                    <FontAwesomeIcon icon={faQrcode} />
                    {t("QR code")}
                  </button>
                </li>
                {shareLinks.map((social) => (
                  <li key={social.name}>
                    <a
                      className="share-grid__item"
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <FontAwesomeIcon icon={social.icon} />
                      {social.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Popup>
    </div>
  );
}
