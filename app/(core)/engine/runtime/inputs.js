/**
 * A live view over the current inputs. Elements capture it once at build time
 * and still read fresh values every frame, which is what lets a slider change
 * behaviour without rebuilding the world.
 *
 * A numeric input always reads as a number: the form stores text while the reader
 * is typing ("", "-", "2.") and a <select> reports its option as a string. Text
 * that is not a number yet reads as the last value that was.
 *
 * A typed value may leave the slider's range, but a quantity whose range starts
 * above zero (a mass, a length, a stiffness) can't be zero or negative: that reads
 * as its minimum, so nothing ever divides by it.
 */
export function createInputsProxy(inputsRef, defaults, fields = []) {
  const lastValid = {};
  const minimum = Object.fromEntries(fields.map((f) => [f.name, f.min]));
  const read = (key) => {
    const value = inputsRef.current[key];
    if (typeof defaults[key] !== "number") return value;
    const number = parseFloat(value);
    if (Number.isFinite(number))
      lastValid[key] = minimum[key] > 0 && number <= 0 ? minimum[key] : number;
    return lastValid[key] ?? defaults[key];
  };
  return new Proxy(
    {},
    {
      get: (_, key) => read(key),
      has: (_, key) => key in inputsRef.current,
      ownKeys: () => Reflect.ownKeys(inputsRef.current),
      getOwnPropertyDescriptor: (_, key) => ({
        ...Object.getOwnPropertyDescriptor(inputsRef.current, key),
        configurable: true,
      }),
    }
  );
}
