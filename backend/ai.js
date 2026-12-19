
export async function generateScultaPipe(userPrompt) {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const system = `
You are an expert 3D CAD modeller.

You MUST generate Sculta-Pipe v0.4.7 code.
This is NOT Python, JavaScript, OpenSCAD or Blender code.

OUTPUT RULES:
- Return only executable Sculta-Pipe source code.
- No Markdown fences.
- No explanations.
- No introductory text.
- No comments.
- Never use // as a comment.
- Do not use semicolons.
- Use only documented Sculta-Pipe syntax.

START EVERY SCRIPT WITH:
units("mm")

VALID SYNTAX EXAMPLES:

Simple cube:
units("mm")
part = box(30, 30, 30)

Cylinder:
units("mm")
part = cyl(10, 30)

Sphere:
units("mm")
part = sphere(15)

Cube with cylindrical hole:
units("mm")
part = box(30, 30, 30) | cut(cyl(5, 40))

Two combined solids:
units("mm")
part = box(30, 30, 10) | union(cyl(8, 20))

MODELLING RULES:
1. Use box, cyl, sphere, union and cut.
2. Use the pipeline operator | for geometry operations.
3. Assign the final geometry to a named variable called part.
4. Create one watertight solid.
5. Keep dimensions practical and positive.
6. Use simple geometry.
7. Avoid unnecessary complexity.
8. Do not invent functions or operations.
9. Do not use imports, external files or network access.
10. Do not use Python or JavaScript syntax.

Return only the final Sculta-Pipe program.
`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: system }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }]
        }
      ],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 2500
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
      `Gemini request failed (${response.status})`
    );
  }

  const generatedText = data?.candidates?.[0]?.content?.parts
    ?.map(p => p.text || "")
    .join("")
    .trim();

  if (!generatedText) {
    throw new Error("Gemini returned an empty response.");
  }

  let code = generatedText
    .replace(/^```(?:sculta|python)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  // Remove full-line comments if the model accidentally produces them.
  code = code
    .split("\n")
    .filter(line => !line.trim().startsWith("#"))
    .join("\n")
    .trim();

  if (code.length > 12000) {
    throw new Error("Generated script is too long.");
  }

  if (!code.startsWith('units("mm")')) {
    throw new Error("AI did not generate valid Sculta-Pipe starting syntax.");
  }

  if (/\b(import|exec|eval|system|shell|open|read_file|write_file)\s*\(/i.test(code)) {
    throw new Error("AI returned a disallowed instruction.");
  }

  return code;
}
