import { useEffect, useState } from "react";
import ModelViewer from "./ModelViewer.jsx";

const examples = [
  "A rectangular mounting plate, 80 mm by 50 mm, 8 mm thick, with four corner holes.",
  "A small cylindrical desk stand with a wide circular base and a central upright post.",
  "A simple gear-shaped wheel with a central shaft hole."
];

export default function App() {
  const [prompt, setPrompt] = useState(examples[0]);
  const [format, setFormat] = useState("glb");
  const [url, setUrl] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("Ready");

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  }, [url, downloadUrl]);

  async function generate() {
    if (!prompt.trim() || busy) return;
    setBusy(true); setError(""); setStatus("Asking AI to design your model…");
    if (url) URL.revokeObjectURL(url);
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    setUrl(""); setDownloadUrl("");
    try {
      const response = await fetch("https://sculta-ai-creator.onrender.com/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), format })
      });
      if (!response.ok) {
        let message = `Generation failed (${response.status})`;
        try { message = (await response.json()).error || message; } catch {}
        throw new Error(message);
      }
      const blob = await response.blob();
      const fileUrl = URL.createObjectURL(blob);
      setDownloadUrl(fileUrl);
      if (format === "glb") setUrl(fileUrl);
      setStatus("Model generated and exported.");
    } catch (e) {
      setError(e.message || "Something went wrong.");
      setStatus("Generation failed");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!downloadUrl) return;
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = `sculta-model.${format}`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">S</div>
        <div><div className="brand">SCULTA <span>AI STUDIO</span></div><div className="tagline">Describe it. Build it. Download it.</div></div>
        <div className="engine-pill"><i /> SCULTA ENGINE</div>
      </header>

      <section className="intro">
        <div className="eyebrow">AI-POWERED 3D MODELLING</div>
        <h1>Turn your ideas into <em>3D objects.</em></h1>
        <p>Describe a part or product in plain English. AI writes the modelling instructions and Sculta builds the geometry.</p>
      </section>

      <section className="workspace">
        <div className="panel prompt-panel">
          <div className="panel-heading"><span>01 / YOUR IDEA</span><span className="muted">TEXT TO 3D</span></div>
          <label htmlFor="prompt">Describe the object</label>
          <textarea id="prompt" maxLength={600} value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Example: Create a mounting plate with four holes…" />
          <div className="char-count">{prompt.length}/600</div>
          <div className="examples-label">TRY AN EXAMPLE</div>
          <div className="examples">
            {examples.map((item, i) => <button key={i} className="example" onClick={() => setPrompt(item)}>{["Mounting plate", "Desk stand", "Gear"][i]} <span>↗</span></button>)}
          </div>
          <div className="format-row">
            <label htmlFor="format">Export format</label>
            <select id="format" value={format} onChange={e => setFormat(e.target.value)}>
              <option value="glb">GLB · Preview + 3D</option>
              <option value="stl">STL · 3D printing</option>
              <option value="obj">OBJ · 3D editing</option>
              <option value="step">STEP · CAD exchange</option>
            </select>
          </div>
          <button className="generate" onClick={generate} disabled={busy || prompt.trim().length < 5}>
            {busy ? <><span className="spinner" /> Building your model…</> : <>Generate 3D model <span>→</span></>}
          </button>
          <div className="status">{status}</div>
          {error && <div className="error">{error}</div>}
        </div>

        <div className="panel preview-panel">
          <div className="panel-heading"><span>02 / 3D PREVIEW</span><span className="muted">DRAG TO ORBIT · SCROLL TO ZOOM</span></div>
          {url ? <ModelViewer url={url} /> : <div className="empty-preview"><div className="cube-icon">◇</div><strong>Your 3D model appears here</strong><span>Write a description and generate your first model.</span></div>}
          <div className="preview-footer">
            <span><i className="live-dot" /> {url ? "MODEL READY" : "WAITING FOR MODEL"}</span>
            <button onClick={download} disabled={!downloadUrl}>↓ Download {format.toUpperCase()}</button>
          </div>
        </div>
      </section>
      <footer><span>SCULTA AI STUDIO · MVP</span><span>Geometry generated locally · AI powered by Gemini</span></footer>
    </main>
  );
}
