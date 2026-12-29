export default function getBackgroundColor(): number[] | null {
  // The stage paints the canvas frame, so the sketch and its frame are one.
  const surface = document.querySelector(".screen") ?? document.body;
  const matches = getComputedStyle(surface).backgroundColor.match(/\d+/g);

  if (!matches) {
    return null;
  }

  return matches.map(Number);
}
