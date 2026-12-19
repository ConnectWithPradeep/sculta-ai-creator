
import { evalPipe, exportMesh } from "sculta-3d";

export async function createModel(code, format) {
  console.log("========== GENERATED SCULTA CODE ==========");
  console.log(code);
  console.log("========== END GENERATED CODE =============");

  const observation = await evalPipe(code, {
    strict: true
  });

  const bytes = await exportMesh(code, format);

  if (
    !bytes ||
    (!(bytes instanceof Uint8Array) && !Buffer.isBuffer(bytes))
  ) {
    throw new Error("Sculta did not return export bytes.");
  }

  return { bytes, observation };
}
