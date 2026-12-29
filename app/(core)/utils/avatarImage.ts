const SIZE = 256;

/**
 * The picture as a small square JPEG data URL, cropped to its centre. Drawing it
 * again also drops the file's metadata, such as where a photo was taken.
 * Throws when the browser can't read the file as an image.
 */
export async function toAvatar(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#fff"; // under a transparent picture: JPEG has no alpha
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE
  );
  bitmap.close();
  // Not WebP: Safari can't write it and would return a much larger PNG.
  return canvas.toDataURL("image/jpeg", 0.85);
}
