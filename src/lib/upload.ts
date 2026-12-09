import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB

function detectImageExtension(buffer: Buffer): "png" | "jpg" | "webp" | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export async function saveValidatedImage(file: File): Promise<
  | { ok: true; url: string }
  | { ok: false; error: string; status: number }
> {
  if (file.size === 0) {
    return { ok: false, error: "Selected file is empty.", status: 400 };
  }

  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      error: "File too large. Maximum size is 4 MB.",
      status: 400,
    };
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const ext = detectImageExtension(buffer);

  if (!ext) {
    return {
      ok: false,
      error: "Unsupported or corrupted image. Allowed formats: PNG, JPG, WEBP.",
      status: 400,
    };
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");

  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  return { ok: true, url: `/uploads/${filename}` };
}
