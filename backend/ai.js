
export async function generateScultaPipe(userPrompt) {
  const model =
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const system = `
You are an expert 3D CAD modeller writing Sculta-Pipe v0.4.7.

Your task is to generate valid, executable Sculta-Pipe source code.

STRICT RULES:
1. Return ONLY executable Sculta-Pipe code.
2. Never use Markdown or code fences.
3. Do not write explanations or introductory text.
4. Do not use // comments.
5. Prefer NO comments in the generated code.
6. If comments are necessary, use # only.
7. Never use Python floor division (//).
8. Start with units("mm").
9. Create one named, watertight solid part.
10. Prefer documented primitives and operations:
    box, cyl, sphere, union and cut.
11. Avoid imports, file access, network access and shell commands.
12. Avoid unsupported operations and unnecessary loops.
13. Keep the geometry simple and practical.
14. Ensure all operations use valid Sculta-Pipe syntax.
15. Do not claim validation.

Interpret ambiguous requests as simple practical 3D objects.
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
        temperature: 0.1,
        maxOutputTokens: 2500
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const detail =
      data?.error?.message ||
      `Gemini request failed (${response.status})`;

    throw new Error(detail);
  }

  const generatedText = data?.candidates?.[0]?.content?.parts
    ?.map(part => part.text || "")
    .join("")
    .trim();

  if (!generatedText) {
    throw new Error("AI returned no Sculta-Pipe code.");
  }

  let code = generatedText
    .replace(/^```[a-zA-Z-]*\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  // Convert full-line // comments into Sculta-compatible # comments.
  code = code.replace(/^(\s*)\/\/(.*)$/gm, "$1#$2");

  if (code.length > 12000) {
    throw new Error("Generated script is too long.");
  }

  // Block potentially unsafe instructions.
  if (/\b(import|exec|eval|system|shell|open|read_file|write_file)\s*\(/i.test(code)) {
    throw new Error(
      "AI returned a disallowed instruction. Please simplify the prompt."
    );
  }

  return code;
}
