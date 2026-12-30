// Runs the real files in simulations/ without a browser: same build, update, step,
// render and info as createSimulation, with a p5 that draws nothing.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import ts from "typescript";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.."
);
const at = (file) => pathToFileURL(path.join(ROOT, file)).href;
const STUBS = {
  // The component shell is not wanted here, only the spec it is given.
  "createSimulation.jsx": "export default (spec) => spec;",
  "useTranslation.ts": "export default () => ({ t: (text) => text });",
};

registerHooks({
  // Next resolves imports without an extension, Node doesn't.
  resolve(specifier, context, next) {
    if (!specifier.startsWith(".") || path.extname(specifier))
      return next(specifier, context);
    const found = [".js", ".ts", ".tsx", ".jsx"].find((extension) =>
      existsSync(new URL(specifier + extension, context.parentURL))
    );
    return next(specifier + (found ?? ""), context);
  },
  load(url, context, next) {
    const stub = Object.keys(STUBS).find((name) => url.endsWith(`/${name}`));
    if (stub)
      return { format: "module", source: STUBS[stub], shortCircuit: true };
    if (!/\.[jt]sx$/.test(url)) return next(url, context);
    const { outputText } = ts.transpileModule(
      readFileSync(fileURLToPath(url), "utf8"),
      {
        fileName: "simulation.jsx",
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ESNext,
          jsx: ts.JsxEmit.ReactJSX,
        },
      }
    );
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

const { World } = await import(at("app/(core)/engine/World.js"));
const { createInputsProxy } = await import(
  at("app/(core)/engine/runtime/inputs.js")
);
const { setCanvasHeight } = await import(at("app/(core)/constants/Utils.js"));

export const DT = 1 / 120;

class Vector {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  set(x, y) {
    this.x = x;
    this.y = y;
    return this;
  }
  copy() {
    return new Vector(this.x, this.y);
  }
  mult(s) {
    return this.set(this.x * s, this.y * s);
  }
  magSq() {
    return this.x * this.x + this.y * this.y;
  }
  mag() {
    return Math.sqrt(this.magSq());
  }
}

/** Anything a drawing asks for: every property is a function that does nothing. */
const nothing = () =>
  new Proxy(function () {}, {
    get: (target, key) =>
      key === Symbol.toPrimitive ? () => 0 : (target[key] ?? nothing()),
    set: (target, key, value) => ((target[key] = value), true),
    apply: () => nothing(),
  });

globalThis.document ??= {
  body: { dataset: {} },
  createElement: () => ({
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }),
      putImageData() {},
      drawImage() {},
    }),
  }),
};

function fakeP5(width, height) {
  let seed = 1;
  let clock = 0;
  const real = {
    width,
    height,
    mouseX: 0,
    mouseY: 0,
    mouseIsPressed: false,
    deltaTime: 1000 * DT,
    drawingContext: nothing(),
    createVector: (x, y) => new Vector(x, y),
    randomSeed: (value) => (seed = value),
    random: (low = 1, high) => {
      seed = (seed * 48271) % 2147483647;
      const u = seed / 2147483647;
      return high === undefined ? u * low : low + u * (high - low);
    },
    millis: () => (clock += 8),
    textWidth: (text) => 7 * String(text).length,
  };
  return new Proxy(real, { get: (t, key) => (key in t ? t[key] : nothing()) });
}

/**
 * Start a simulation. `advance(seconds, each)` runs it; `info()` is what the
 * mapper receives and `readout()` what the reader sees.
 */
export async function start(name, inputs = {}, size = {}) {
  const spec = (await import(at(`simulations/${name}.jsx`))).default;
  const { config } = spec;
  const p = fakeP5(size.width ?? 1100, size.height ?? 650);
  setCanvasHeight(p.height);

  const current = { current: { ...config.INITIAL_INPUTS, ...inputs } };
  const values = createInputsProxy(
    current,
    config.INITIAL_INPUTS,
    config.INPUT_FIELDS
  );
  const refs = {};
  const infoRefs = { refs: { current: refs }, ...spec.simInfoRefs?.() };
  let world;
  let handles;
  const context = (extra) => ({
    p,
    world,
    inputs: values,
    handles,
    refs,
    infoRefs,
    bounds: world.bounds,
    setOverlay() {},
    setInput: (key, value) => (current.current[key] = value),
    rebuild,
    ...extra,
  });
  function rebuild() {
    world = new World(p, { ...spec.world, inputs: values });
    handles = spec.build(context()) ?? {};
  }
  rebuild();

  const run = {
    values,
    refs,
    infoRefs,
    p,
    fields: config.INPUT_FIELDS,
    get world() {
      return world;
    },
    get handles() {
      return handles;
    },
    step() {
      spec.update?.(context({ dt: DT, steps: 1 }));
      world.step(DT);
    },
    render() {
      world.render();
      spec.draw?.(context({ dt: DT }));
    },
    info: () => spec.info(context({ dt: DT })),
    readout() {
      const payload = run.info();
      if (!payload) return {};
      return config.SimInfoMapper(
        payload.state ?? payload,
        payload.context ?? {},
        infoRefs
      );
    },
    advance(seconds, each) {
      for (let i = Math.round(seconds / DT); i > 0; i--) {
        run.step();
        if (each?.(world.time) === false) return;
      }
    },
  };
  return run;
}
