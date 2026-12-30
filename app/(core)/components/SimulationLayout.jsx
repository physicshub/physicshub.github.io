// app/components/SimulationLayout.jsx
import { useEffect } from "react";
import useTranslation from "../hooks/useTranslation.ts";
import { resetTime } from "../constants/Time.js";
import Controls from "./Controls.jsx";
import useAuth from "../hooks/useAuth.ts";
import { useFeedbackAfterUse } from "../hooks/useFeedbackMoment.ts";
import { noteActivity } from "../hooks/useActivity.ts";
import { buildSimulationUrl, simIdFromPath } from "../utils/simulationUrl.js";

export default function SimulationLayout({
  onReset,
  onStepBack,
  inputs,
  initialInputs,
  simulation,
  onLoad,
  children,
  dynamicInputs,
  liveValues,
}) {
  const { t, meta } = useTranslation();
  const isCompleted = meta?.completed || false;

  const { user } = useAuth();
  const noteUse = useFeedbackAfterUse(simulation);
  const note = () => {
    noteActivity(simIdFromPath(simulation), user?.id);
    noteUse();
  };

  // Reset time on simulation change
  useEffect(() => {
    resetTime();
  }, [simulation]);

  return (
    <div className={isCompleted ? "notranslate" : ""}>
      {/* On wide screens the parameters dock beside the canvas and its bar;
          below 1080px everything stacks in the same reading order. */}
      <div
        className="simulation-stage"
        onPointerDownCapture={note}
        onKeyDownCapture={note}
      >
        <div className="simulation-stage__canvas">
          {children}
          {/* Shown only in embed mode (CSS), so it never changes the layout. */}
          <a
            className="embed-open-link"
            href={buildSimulationUrl(simulation, inputs, initialInputs ?? {})}
            target="_blank"
            rel="noopener"
          >
            {t("Open on PhysicsHub")} ↗
          </a>
        </div>

        <Controls
          onReset={onReset}
          onStepBack={onStepBack}
          inputs={inputs}
          initialInputs={initialInputs}
          simulation={simulation}
          onLoad={onLoad}
        />
        <aside className="simulation-stage__panel">
          {dynamicInputs}
          {liveValues}
        </aside>
      </div>
    </div>
  );
}
