import { evalPipe, exportMesh } from "sculta-3d";

export async function createModel(code, format) {
  // Strict mode enforces Sculta's mesh invariants before export.
  const observation = await evalPipe(code, { strict: true });

  // Sculta's documented JS helper returns the exported file bytes.
  const bytes = await exportMesh(code, format);

  if (!bytes || !(bytes instanceof Uint8Array) && !Buffer.isBuffer(bytes)) {
    throw new Error("Sculta did not return export bytes.");
  }
  return { bytes, observation };
}
