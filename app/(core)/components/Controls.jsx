import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCompress,
  faEllipsis,
  faExpand,
  faForwardStep,
  faPause,
  faPlay,
  faBackwardStep,
  faRotateLeft,
} from "@fortawesome/free-solid-svg-icons";
import useTranslation from "../hooks/useTranslation.ts";
import {
  MANUAL_STEP,
  getTimeScale,
  isPaused,
  resetTime,
  setPause,
  setTimeScale,
  stepSimulation,
} from "../constants/Time.js";
import SaveButton from "./controls/SaveButton.jsx";
import DeleteButton from "./controls/DeleteButton.jsx";
import DownloadButton from "./controls/DownloadButton.jsx";
import UploadButton from "./controls/UploadButton.jsx";
import ShareLinkControl from "./controls/ShareLinkControl.jsx";
import NamedSetups from "./controls/NamedSetups.jsx";
import EmbedCodeControl from "./controls/EmbedCodeControl.jsx";
import { simIdFromPath } from "../utils/simulationUrl.js";

const SPEEDS = [0.25, 0.5, 1, 2];

/**
 * The bar under the stage. Time on the left, the reader's work on the right,
 * and what is needed once in a while in the "…" menu. In full screen and in an
 * embed the same bar floats over the sketch with only the time part (CSS).
 */
export default function Controls({
  onReset,
  onStepBack,
  inputs,
  initialInputs,
  simulation: path,
  onLoad,
}) {
  const { t, meta } = useTranslation();
  const [paused, setPaused] = useState(isPaused);
  const [speed, setSpeed] = useState(getTimeScale);
  const [atStart, setAtStart] = useState(false); // nothing left to step back to
  const [menuOpen, setMenuOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const barRef = useRef(null);
  const menuRef = useRef(null);

  const simId = simIdFromPath(path);
  const simulation = path.replaceAll(/[/#]/g, "");
  const share = { inputs, initialInputs, simulation: path };

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const pause = (value) => {
    setPause(value);
    setPaused(value);
    setAtStart(false);
  };
  const changeSpeed = (value) => {
    setTimeScale(value);
    setSpeed(value);
  };
  const restart = () => {
    resetTime();
    setPaused(false);
    setAtStart(false);
    onReset?.();
  };
  const step = () => {
    pause(true);
    stepSimulation(MANUAL_STEP);
  };
  const stepBack = () => {
    pause(true);
    setAtStart(!onStepBack?.());
  };
  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else barRef.current?.closest(".simulation-stage")?.requestFullscreen();
  };

  return (
    <div
      ref={barRef}
      className={`simulation-controls ${meta?.completed ? "notranslate" : ""}`}
    >
      <button
        type="button"
        className="ph-btn ph-btn--primary simulation-controls__play"
        onClick={() => pause(!paused)}
      >
        <FontAwesomeIcon icon={paused ? faPlay : faPause} fixedWidth />
        <span>{paused ? t("Play") : t("Pause")}</span>
      </button>
      <button
        type="button"
        className="ph-btn ph-btn--ghost"
        onClick={restart}
        title={t("Restart")}
        aria-label={t("Restart")}
      >
        <FontAwesomeIcon icon={faRotateLeft} />
        <span className="simulation-controls__label">{t("Restart")}</span>
      </button>
      <div className="simulation-controls__steps">
        <button
          type="button"
          className="ph-btn ph-btn--ghost"
          onClick={stepBack}
          disabled={atStart}
          title={t("Pause and move one step back")}
          aria-label={t("Pause and move one step back")}
        >
          <FontAwesomeIcon icon={faBackwardStep} />
        </button>
        <button
          type="button"
          className="ph-btn ph-btn--ghost"
          onClick={step}
          title={t("Pause and move one step forward")}
          aria-label={t("Pause and move one step forward")}
        >
          <FontAwesomeIcon icon={faForwardStep} />
        </button>
      </div>

      {/* The same choice twice, one shown per width: four keys or a list. */}
      <div
        className="seg simulation-controls__speeds"
        role="group"
        aria-label={t("Speed")}
      >
        {SPEEDS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={speed === value}
            onClick={() => changeSpeed(value)}
          >
            {value}×
          </button>
        ))}
      </div>
      <select
        className="simulation-controls__speed"
        value={speed}
        onChange={(event) => changeSpeed(Number(event.target.value))}
        aria-label={t("Speed")}
      >
        {SPEEDS.map((value) => (
          <option key={value} value={value}>
            {value}×
          </option>
        ))}
      </select>

      <div className="simulation-controls__end">
        <div className="simulation-controls__work">
          <SaveButton inputs={inputs} simulation={simulation} simId={simId} />
          <ShareLinkControl {...share} />
        </div>
        {document.fullscreenEnabled ? (
          <button
            type="button"
            className="ph-btn ph-btn--quiet"
            onClick={toggleFullscreen}
            title={fullscreen ? t("Exit full screen") : t("Full screen")}
            aria-label={fullscreen ? t("Exit full screen") : t("Full screen")}
          >
            <FontAwesomeIcon icon={fullscreen ? faCompress : faExpand} />
          </button>
        ) : null}
        <div className="simulation-menu" ref={menuRef}>
          <button
            type="button"
            className="ph-btn ph-btn--quiet"
            onClick={() => setMenuOpen(!menuOpen)}
            title={t("More actions")}
            aria-label={t("More actions")}
            aria-expanded={menuOpen}
          >
            <FontAwesomeIcon icon={faEllipsis} />
          </button>
          {/* Hidden, not unmounted: the share and download dialogs live here. */}
          <div className="simulation-menu__items" hidden={!menuOpen}>
            <div className="simulation-menu__narrow">
              <SaveButton
                inputs={inputs}
                simulation={simulation}
                simId={simId}
              />
              <ShareLinkControl {...share} />
            </div>
            <NamedSetups inputs={inputs} simId={simId} />
            <EmbedCodeControl {...share} />
            <DownloadButton inputs={inputs} simulation={simulation} />
            <UploadButton onLoad={onLoad} />
            <DeleteButton simulation={simulation} simId={simId} />
          </div>
        </div>
      </div>
    </div>
  );
}
