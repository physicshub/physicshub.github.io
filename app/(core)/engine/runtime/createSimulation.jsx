"use client";

/**
 * createSimulation — turns a declarative spec into a finished simulation page.
 *
 * Everything that used to be copy-pasted into every simulation file lives here
 * exactly once: input state and persistence, the reset/load controls, canvas
 * setup and resizing, the fixed-timestep loop, pointer event dispatch, the
 * background, and the sim-info panel. A simulation is left with only the part
 * that is actually about physics — which bodies exist and what acts on them.
 *
 *   export default createSimulation({
 *     config: SimplePendulumConfig,
 *     build: ({ world, inputs, bounds }) => {
 *       const pivot = world.addAnchor(bounds.width / 2, bounds.height * 0.9);
 *       const bob = world.addBody({ mass: () => inputs.mass, size: 0.3 });
 *       world.add(
 *         Gravity({ g: () => inputs.gravity }),
 *         Damping({ c: () => inputs.damping }),
 *         Distance(bob, pivot, () => inputs.length)
 *       );
 *       return { bob, pivot };
 *     },
 *   });
 */

import { useState, useCallback, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";

import World from "../World.js";
import { Backdrop } from "../render/Backdrop.js";
import {
  computeSteps,
  MANUAL_STEP,
  resetTime,
  isPaused,
  setPause,
} from "../../constants/Time.js";
import { toMeters } from "../../constants/Utils.js";

import SimulationLayout from "../../components/SimulationLayout.jsx";
import { createHistory } from "./history.js";
import { createInputsProxy } from "./inputs.js";
import P5Wrapper from "../../components/P5Wrapper.jsx";
import DynamicInputs from "../../components/inputs/DynamicInputs";
import SimInfoPanel from "../../components/SimInfoPanel.jsx";

import useSimulationState from "../../hooks/useSimulationState";
import useSimInfo from "../../hooks/useSimInfo";
import useExternalInputs from "../../hooks/useExternalInputs";
import { notifyInputChanged } from "../../utils/simulationEvents.js";
import { track } from "../../utils/track.ts";
import { sanitizeInputs, simIdFromPath } from "../../utils/simulationUrl.js";

/**
 * @param {object} spec
 * @param {object} spec.config - The simulation's config module:
 *   `{ INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper? }`.
 * @param {(ctx: object) => object} spec.build - Populate the world. Receives
 *   `{ p, world, inputs, bounds, refs, setOverlay, setInput }` and returns
 *   named handles (bodies, constraints) that later hooks get back as
 *   `handles`. Re-runs on resize.
 * @param {(ctx: object) => void} [spec.update] - Runs once per frame before the
 *   physics steps, for logic that is not a force (relaunching, measuring).
 *   Call `ctx.rebuild()` from here to discard the world and re-run `build`,
 *   which is how a simulation reacts to an input that changes what exists.
 * @param {(ctx: object) => void} [spec.draw] - Extra rendering after the world.
 *   Prefer adding a render element to the world; use this for one-off overlays.
 * @param {(ctx: object) => {state: object, context: object}} [spec.info] - Feeds
 *   `SimInfoMapper`, keeping the existing mapper signature untouched.
 * @param {(ctx: object) => React.ReactNode} [spec.overlay] - DOM drawn over the canvas.
 * @param {string[]} [spec.restartOn] - Inputs that say how the run *starts* (a launch
 *   angle, a starting configuration). Changing one rebuilds the world, so the reader
 *   sees the effect at once instead of having to press restart. Everything else is
 *   read live and must not be listed.
 * @param {object} [spec.world] - `{ solverIterations, substeps, maxStep, fade }`.
 * @param {object} [spec.simInfoRefs] - Refs forwarded to `SimInfoMapper`'s third argument.
 * @returns {React.ComponentType}
 */
export default function createSimulation(spec) {
  const {
    config,
    build,
    update,
    draw,
    info,
    overlay,
    restartOn = [],
    world: worldOptions = {},
  } = spec;

  const { INITIAL_INPUTS, INPUT_FIELDS, SimInfoMapper } = config;

  return function Simulation() {
    const location = usePathname();
    const storageKey = location.replaceAll(/[/#]/g, "");

    const { inputs, setInputs, inputsRef } = useSimulationState(
      INITIAL_INPUTS,
      storageKey,
      INPUT_FIELDS
    );
    const [resetVersion, setResetVersion] = useState(0);

    /**
     * State the sketch can push back into the DOM overlay (a wind indicator, a
     * "landed" banner). Kept out of `refs` because changing it must re-render.
     */
    const [overlayState, setOverlayState] = useState(null);

    const worldRef = useRef(null);
    const historyRef = useRef(null);
    const handlesRef = useRef({});
    /** Free-form per-simulation storage, handed to every hook as `refs`. */
    const refsRef = useRef({});
    const liveInputs = useMemo(
      () => createInputsProxy(inputsRef, INITIAL_INPUTS, INPUT_FIELDS),
      [inputsRef]
    );

    // Some existing SimInfoMappers take a third `refs` argument holding values
    // that accumulate across frames (a running maximum, a launch timestamp).
    // Rebuilt on reset so those accumulators start clean.
    const simInfoRefs = useMemo(() => {
      const extra =
        typeof spec.simInfoRefs === "function"
          ? spec.simInfoRefs()
          : spec.simInfoRefs;
      return { refs: refsRef, ...extra };
    }, [resetVersion]);

    // The sketch writes into these too, so it needs a stable handle it can read
    // from inside p.draw without re-creating the sketch callback.
    const simInfoRefsRef = useRef(simInfoRefs);
    simInfoRefsRef.current = simInfoRefs;
    const { simData, updateSimInfo, resetSimInfo } = useSimInfo({
      customRefs: simInfoRefs,
    });

    const changedRef = useRef(false);
    const handleInputChange = useCallback(
      (name, value) => {
        setInputs((prev) => ({ ...prev, [name]: value }));
        refsRef.current.inputsChanged = true;
        notifyInputChanged(name);
        if (changedRef.current) return;
        changedRef.current = true; // once per visit, not at every slider step
        track("parameter_change", { simulation: simIdFromPath(location) });
      },
      [setInputs, location]
    );

    /**
     * Lets the sketch write an input back, e.g. when dragging an object on the
     * canvas should move its sliders too. The ref is updated synchronously so
     * the very next frame already reads the new value through `inputs`.
     */
    const setInput = useCallback(
      (name, value) => {
        inputsRef.current = { ...inputsRef.current, [name]: value };
        handleInputChange(name, value);
      },
      [inputsRef, handleInputChange]
    );

    const sketch = useCallback(
      (p) => {
        const startingInputs = () =>
          restartOn.map((name) => liveInputs[name]).join("|");
        let builtFrom;

        /** (Re)build the world from scratch. */
        const rebuild = () => {
          builtFrom = startingInputs();
          const world = new World(p, {
            solverIterations: worldOptions.solverIterations,
            substeps: worldOptions.substeps,
            maxStep: worldOptions.maxStep,
            inputs: liveInputs,
          });

          world.add(Backdrop({ fade: worldOptions.fade }));

          worldRef.current = world;
          handlesRef.current =
            build({
              p,
              world,
              inputs: liveInputs,
              refs: refsRef.current,
              infoRefs: simInfoRefsRef.current,
              bounds: world.bounds,
              setOverlay: setOverlayState,
              setInput,
            }) ?? {};

          const { refs, ...accumulators } = simInfoRefsRef.current;
          historyRef.current = createHistory(
            world,
            [refs.current, ...Object.values(accumulators)],
            MANUAL_STEP
          );
          historyRef.current.record();
        };

        /** The argument every user hook receives. */
        const hookContext = (extra = {}) => ({
          p,
          world: worldRef.current,
          inputs: liveInputs,
          handles: handlesRef.current,
          refs: refsRef.current,
          infoRefs: simInfoRefsRef.current,
          bounds: worldRef.current.bounds,
          setOverlay: setOverlayState,
          setInput,
          rebuild,
          ...extra,
        });

        p.setup = () => {
          const { clientWidth, clientHeight } = p._userNode;
          p.createCanvas(clientWidth, clientHeight);
          rebuild();
        };

        // Called by P5Wrapper only when the new space has another shape;
        // otherwise it scales the picture and the run goes on.
        p.onResize = rebuild;

        p.draw = () => {
          if (!worldRef.current) return;
          if (startingInputs() !== builtFrom) rebuild();
          const world = worldRef.current;

          world.bounds.width = toMeters(p.width);
          world.bounds.height = toMeters(p.height);

          const { dt, steps } = computeSteps(p);

          // A step by hand: keep where it starts from, so a step back returns there.
          if (steps && isPaused()) historyRef.current.record(true);

          update?.(hookContext({ dt, steps }));
          for (let i = 0; i < steps; i++) world.step(dt);

          world.render();
          draw?.(hookContext({ dt }));

          if (SimInfoMapper && info) {
            const payload = info(hookContext({ dt }));
            if (payload) {
              updateSimInfo(
                p,
                payload.state ?? payload,
                payload.context ?? {},
                SimInfoMapper
              );
            }
          }

          if (steps) historyRef.current.record();
        };

        // --- Pointer events, dispatched to any element that wants them --------
        const dispatch = (hook) => {
          const world = worldRef.current;
          if (!world) return;
          const ctx = hookContext();
          for (const element of world.elements) {
            if (element.enabled === false) continue;
            element[hook]?.(ctx);
          }
        };

        // p5 listens on the whole window: a press on the parameters, the bar, a
        // dialog or the live values over the canvas is not a press on the scene.
        const onScene = (event) =>
          !event?.target || p._userNode.contains(event.target);
        p.mousePressed = (event) => {
          if (onScene(event)) dispatch("onPointerDown");
        };
        p.mouseDragged = () => dispatch("onPointerMove");
        p.mouseReleased = () => dispatch("onPointerUp");
        p.doubleClicked = (event) => {
          if (onScene(event)) dispatch("onDoubleClick");
        };
      },
      [liveInputs, updateSimInfo, setInput]
    );

    const handleReset = useCallback(() => {
      const wasPaused = isPaused();
      resetTime();
      resetSimInfo();
      refsRef.current = {};
      if (wasPaused) setPause(true);
      setResetVersion((v) => v + 1);
    }, [resetSimInfo]);

    const handleStepBack = useCallback(
      () => historyRef.current?.back() ?? false,
      []
    );

    // Every set of inputs from outside the controls — an uploaded JSON file, a
    // community preset, a cloud-saved config — is untrusted: sanitised against
    // the config and laid over the defaults.
    const handleLoad = useCallback(
      (loadedInputs) => {
        resetSimInfo();
        setInputs({
          ...INITIAL_INPUTS,
          ...sanitizeInputs(loadedInputs, INITIAL_INPUTS, INPUT_FIELDS),
        });
        setResetVersion((v) => v + 1);
      },
      [setInputs, resetSimInfo]
    );

    // Community presets ("Try") and the signed-in user's cloud-saved config.
    const simId = simIdFromPath(location);
    useExternalInputs(
      simId,
      INITIAL_INPUTS,
      INPUT_FIELDS,
      inputsRef,
      handleLoad
    );

    return (
      <SimulationLayout
        onReset={handleReset}
        onStepBack={handleStepBack}
        inputs={inputs}
        initialInputs={INITIAL_INPUTS}
        simulation={location}
        onLoad={handleLoad}
        dynamicInputs={
          <DynamicInputs
            config={INPUT_FIELDS}
            values={inputs}
            onChange={handleInputChange}
          />
        }
        liveValues={<SimInfoPanel data={simData} />}
      >
        <P5Wrapper sketch={sketch} key={resetVersion} />
        {overlay?.({ inputs, state: overlayState, refs: refsRef.current })}
      </SimulationLayout>
    );
  };
}
