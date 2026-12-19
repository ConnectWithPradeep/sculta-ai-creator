export async function generateScultaPipe(userPrompt) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const system = `You are a careful 3D CAD modeller writing Sculta-Pipe v0.4.7.
Return ONLY executable Sculta-Pipe source code, no markdown fences or explanations.
Create one named, watertight solid part. Use simple documented primitives and operations.
Use units("mm") at the top. Prefer box, cyl, sphere, union and cut.
Avoid unsupported operations, imports, loops unless essential, file/network access, and multiple disconnected solids.
Make a practical simple interpretation if the request is ambiguous.
Do not claim validation; the geometry engine will validate it.`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.15, maxOutputTokens: 2500 }
    })
  });

  const data = await response.json();
  if (!response.ok) {
    const detail = data?.error?.message || `Gemini request failed (${response.status})`;
    throw new Error(detail);
  }
  const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
  if (!text) throw new Error("AI returned no Sculta-Pipe code.");

  const code = text.replace(/^```[a-zA-Z-]*\s*/i, "").replace(/\s*```$/, "").trim();
  if (code.length > 12000) throw new Error("Generated script is too long.");
  // Basic defence-in-depth. Sculta-Pipe is not JavaScript, but reject suspicious directives.
  if (/\b(import|exec|eval|system|shell|open|read_file|write_file)\s*\(/i.test(code)) {
    throw new Error("AI returned a disallowed instruction. Please simplify the prompt.");
  }
  return code;
}
