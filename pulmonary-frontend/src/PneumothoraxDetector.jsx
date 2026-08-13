import { useState, useRef, useCallback } from "react";

const API_URL = "http://localhost:8000/api/v1/pneumothorax/predict";

const URGENCY_CONFIG = {
  High: {
    color: "#ff3b3b",
    bg: "rgba(255,59,59,0.12)",
    border: "rgba(255,59,59,0.4)",
    icon: "⚠️",
    label: "HIGH URGENCY",
  },
  Moderate: {
    color: "#ff9500",
    bg: "rgba(255,149,0,0.12)",
    border: "rgba(255,149,0,0.4)",
    icon: "⚡",
    label: "MODERATE",
  },
  Low: {
    color: "#30d158",
    bg: "rgba(48,209,88,0.12)",
    border: "rgba(48,209,88,0.4)",
    icon: "✓",
    label: "LOW URGENCY",
  },
};

export default function PneumothoraxDetector() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [patientId, setPatientId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const [heatmapMode, setHeatmapMode] = useState("boundary"); // "boundary" or "standard"

  const handleFile = useCallback((f) => {
    if (!f || !f.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }
    setFile(f);
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  }, []);

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files[0];
      handleFile(f);
    },
    [handleFile]
  );

  const onInputChange = (e) => handleFile(e.target.files[0]);

  const handleSubmit = async () => {
    if (!file) return setError("Please select an X-ray image.");
    if (!patientId.trim()) return setError("Please enter a Patient ID.");

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("patient_id", patientId.trim());
      formData.append("file", file);

      const res = await fetch(API_URL, { method: "POST", body: formData });
      if (!res.ok) throw new Error(`Server error: ${res.status}`);
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || "Connection failed. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setPatientId("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const urgency = result ? URGENCY_CONFIG[result.urgency] || URGENCY_CONFIG.Low : null;
  const detected = result?.prediction === "Pneumothorax Detected";

  return (
    <div style={styles.root}>
      {/* Background grid */}
      <div style={styles.grid} />

      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div style={styles.logo}>
            <span style={styles.logoIcon}>⊕</span>
            <div>
              <div style={styles.logoTitle}>PULMONARY CDSS</div>
              <div style={styles.logoSub}>Clinical Decision Support System</div>
            </div>
          </div>
          <div style={styles.badge}>Component 1 — Pneumothorax</div>
        </div>
      </header>

      <main style={styles.main}>
        {/* Left Panel */}
        <div style={styles.leftPanel}>
          <div style={styles.sectionLabel}>PATIENT INFORMATION</div>

          {/* Patient ID */}
          <div style={styles.field}>
            <label style={styles.label}>Patient ID</label>
            <input
              style={styles.input}
              placeholder="e.g. P001"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              onFocus={(e) => (e.target.style.borderColor = "#00d4ff")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.1)")}
            />
          </div>

          {/* Upload Zone */}
          <div style={styles.sectionLabel}>CHEST X-RAY</div>
          <div
            style={{
              ...styles.dropZone,
              borderColor: dragging ? "#00d4ff" : "rgba(255,255,255,0.15)",
              background: dragging ? "rgba(0,212,255,0.05)" : "rgba(255,255,255,0.02)",
            }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={onInputChange}
            />
            {preview ? (
              <img src={preview} alt="X-ray preview" style={styles.previewImg} />
            ) : (
              <div style={styles.dropContent}>
                <div style={styles.dropIcon}>⊞</div>
                <div style={styles.dropText}>Drop X-ray here</div>
                <div style={styles.dropSub}>or click to browse</div>
                <div style={styles.dropFormats}>PNG · JPG · DICOM</div>
              </div>
            )}
          </div>

          {file && (
            <div style={styles.fileName}>
              <span style={styles.fileNameIcon}>📁</span>
              <span>{file.name}</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={styles.errorBox}>
              <span>⚠</span> {error}
            </div>
          )}

          {/* Buttons */}
          <div style={styles.btnRow}>
            <button
              style={{
                ...styles.btn,
                ...styles.btnPrimary,
                opacity: loading || !file || !patientId ? 0.5 : 1,
                cursor: loading || !file || !patientId ? "not-allowed" : "pointer",
              }}
              onClick={handleSubmit}
              disabled={loading || !file || !patientId}
            >
              {loading ? (
                <span style={styles.spinner}>◌</span>
              ) : (
                "▶  ANALYSE"
              )}
            </button>
            <button style={{ ...styles.btn, ...styles.btnSecondary }} onClick={reset}>
              ↺  RESET
            </button>
          </div>
        </div>

        {/* Right Panel */}
        <div style={styles.rightPanel}>
          {!result && !loading && (
            <div style={styles.placeholder}>
              <div style={styles.placeholderIcon}>◎</div>
              <div style={styles.placeholderText}>
                Upload a chest X-ray and click Analyse
              </div>
              <div style={styles.placeholderSub}>
                AI will detect pneumothorax, generate a heatmap, and assess urgency
              </div>
            </div>
          )}

          {loading && (
            <div style={styles.placeholder}>
              <div style={{ ...styles.placeholderIcon, animation: "spin 1s linear infinite" }}>
                ◌
              </div>
              <div style={styles.placeholderText}>Analysing X-ray...</div>
              <div style={styles.placeholderSub}>Running EfficientNetB0 + Grad-CAM</div>
            </div>
          )}

          {result && (
            <div style={styles.results}>
              {/* Urgency Banner */}
              <div
                style={{
                  ...styles.urgencyBanner,
                  background: urgency.bg,
                  borderColor: urgency.border,
                  color: urgency.color,
                }}
              >
                <span style={styles.urgencyIcon}>{urgency.icon}</span>
                <span style={styles.urgencyLabel}>{urgency.label}</span>
              </div>

              {/* Prediction Card */}
              <div style={styles.predCard}>
                <div style={styles.predLabel}>DIAGNOSIS</div>
                <div
                  style={{
                    ...styles.predValue,
                    color: detected ? "#ff3b3b" : "#30d158",
                  }}
                >
                  {result.prediction}
                </div>

                <div style={styles.metricsRow}>
                  {/* Confidence */}
                  <div style={styles.metric}>
                    <div style={styles.metricLabel}>Confidence</div>
                    <div style={styles.metricValue}>{result.confidence}%</div>
                    <div style={styles.progressBar}>
                      <div
                        style={{
                          ...styles.progressFill,
                          width: `${result.confidence}%`,
                          background: detected
                            ? "linear-gradient(90deg,#ff3b3b,#ff6b6b)"
                            : "linear-gradient(90deg,#30d158,#5de383)",
                        }}
                      />
                    </div>
                  </div>

                  {/* Raw Score */}
                  <div style={styles.metric}>
                    <div style={styles.metricLabel}>Raw Score</div>
                    <div style={styles.metricValue}>{result.raw_score}</div>
                    <div style={styles.progressBar}>
                      <div
                        style={{
                          ...styles.progressFill,
                          width: `${result.raw_score * 100}%`,
                          background: "linear-gradient(90deg,#00d4ff,#0099cc)",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Meta */}
                <div style={styles.metaRow}>
                  <div style={styles.metaItem}>
                    <span style={styles.metaLabel}>Patient</span>
                    <span style={styles.metaValue}>{result.patient_id}</span>
                  </div>
                  <div style={styles.metaItem}>
                    <span style={styles.metaLabel}>Result ID</span>
                    <span style={styles.metaValue}>{result.result_id?.slice(-8)}</span>
                  </div>
                  <div style={styles.metaItem}>
                    <span style={styles.metaLabel}>Timestamp</span>
                    <span style={styles.metaValue}>
                      {new Date(result.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>

              {result.heatmap_base64 && (
                  <div style={styles.heatmapCard}>
                    <div style={styles.heatmapHeader}>
      <span style={styles.predLabel}>
        {heatmapMode === "boundary" ? "BOUNDARY-AWARE GRAD-CAM" : "STANDARD GRAD-CAM"}
      </span>
                      <span style={styles.heatmapSub}>
        {heatmapMode === "boundary"
            ? "Lung-constrained with pleural boundary"
            : "Raw activation (spreads outside lung)"}
      </span>
                    </div>

                    {/* Toggle buttons */}
                    <div style={styles.toggleRow}>
                      <button
                          style={{
                            ...styles.toggleBtn,
                            ...(heatmapMode === "standard" ? styles.toggleActive : {}),
                          }}
                          onClick={() => setHeatmapMode("standard")}
                      >
                        Standard
                      </button>
                      <button
                          style={{
                            ...styles.toggleBtn,
                            ...(heatmapMode === "boundary" ? styles.toggleActive : {}),
                          }}
                          onClick={() => setHeatmapMode("boundary")}
                      >
                        Boundary-Aware
                      </button>
                    </div>

                    <img
                        src={`data:image/png;base64,${
                            heatmapMode === "boundary"
                                ? result.heatmap_base64
                                : result.standard_heatmap_base64
                        }`}
                        alt="Grad-CAM heatmap overlay"
                        style={styles.heatmapImg}
                    />

                    <div style={styles.heatmapLegend}>
                      <span style={{ color: "#0000ff" }}>■</span> Low &nbsp;
                      <span style={{ color: "#00ff00" }}>■</span> Medium &nbsp;
                      <span style={{ color: "#ffff00" }}>■</span> High &nbsp;
                      <span style={{ color: "#ff0000" }}>■</span> Very High
                    </div>
                  </div>
              )}

              {/* No heatmap needed for non-pneumothorax cases */}
              {!result.heatmap_base64 && (
                  <div style={styles.noHeatmapCard}>
                    <span style={styles.noHeatmapIcon}>✓</span>
                    <div>
                      <div style={styles.noHeatmapTitle}>No Pneumothorax Detected</div>
                      <div style={styles.noHeatmapSub}>
                        No region highlighting required for this result
                      </div>
                    </div>
                  </div>
              )}
            </div>
          )}
        </div>
      </main>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c14; }
        @keyframes spin { to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
      `}</style>
    </div>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: "#080c14",
    color: "#e8edf5",
    fontFamily: "'DM Sans', sans-serif",
    position: "relative",
    overflow: "hidden",
  },
  grid: {
    position: "fixed",
    inset: 0,
    backgroundImage:
      "linear-gradient(rgba(0,212,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.03) 1px, transparent 1px)",
    backgroundSize: "40px 40px",
    pointerEvents: "none",
    zIndex: 0,
  },
  header: {
    position: "relative",
    zIndex: 10,
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(8,12,20,0.8)",
    backdropFilter: "blur(12px)",
  },
  headerInner: {
    maxWidth: 1200,
    margin: "0 auto",
    padding: "16px 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  logoIcon: {
    fontSize: 28,
    color: "#00d4ff",
    fontFamily: "'Space Mono', monospace",
  },
  logoTitle: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 14,
    fontWeight: 700,
    letterSpacing: "0.15em",
    color: "#ffffff",
  },
  logoSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.4)",
    letterSpacing: "0.05em",
    marginTop: 2,
  },
  badge: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 11,
    color: "#00d4ff",
    border: "1px solid rgba(0,212,255,0.3)",
    borderRadius: 4,
    padding: "4px 12px",
    letterSpacing: "0.08em",
  },
  main: {
    position: "relative",
    zIndex: 10,
    maxWidth: 1200,
    margin: "0 auto",
    padding: "32px",
    display: "grid",
    gridTemplateColumns: "360px 1fr",
    gap: 24,
    minHeight: "calc(100vh - 70px)",
  },
  leftPanel: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  sectionLabel: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 10,
    letterSpacing: "0.18em",
    color: "rgba(255,255,255,0.3)",
    marginTop: 8,
    marginBottom: 4,
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  label: {
    fontSize: 12,
    color: "rgba(255,255,255,0.5)",
    letterSpacing: "0.04em",
  },
  input: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 8,
    padding: "10px 14px",
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "'Space Mono', monospace",
    outline: "none",
    transition: "border-color 0.2s",
    width: "100%",
  },
  dropZone: {
    border: "1.5px dashed",
    borderRadius: 12,
    minHeight: 220,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    overflow: "hidden",
    position: "relative",
  },
  dropContent: {
    textAlign: "center",
    padding: 24,
  },
  dropIcon: {
    fontSize: 36,
    color: "rgba(0,212,255,0.4)",
    marginBottom: 12,
    fontFamily: "'Space Mono', monospace",
  },
  dropText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.6)",
    marginBottom: 4,
  },
  dropSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.3)",
    marginBottom: 12,
  },
  dropFormats: {
    fontSize: 10,
    fontFamily: "'Space Mono', monospace",
    color: "rgba(0,212,255,0.5)",
    letterSpacing: "0.12em",
  },
  previewImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: 10,
  },
  fileName: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: 11,
    color: "rgba(255,255,255,0.4)",
    fontFamily: "'Space Mono', monospace",
    background: "rgba(255,255,255,0.03)",
    borderRadius: 6,
    padding: "6px 10px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fileNameIcon: { flexShrink: 0 },
  errorBox: {
    background: "rgba(255,59,59,0.1)",
    border: "1px solid rgba(255,59,59,0.3)",
    borderRadius: 8,
    padding: "10px 14px",
    fontSize: 12,
    color: "#ff6b6b",
    display: "flex",
    gap: 8,
    alignItems: "center",
  },
  btnRow: {
    display: "flex",
    gap: 10,
    marginTop: 4,
  },
  btn: {
    flex: 1,
    padding: "12px 0",
    borderRadius: 8,
    border: "none",
    fontSize: 12,
    fontFamily: "'Space Mono', monospace",
    fontWeight: 700,
    letterSpacing: "0.08em",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  btnPrimary: {
    background: "linear-gradient(135deg, #00d4ff, #0099cc)",
    color: "#080c14",
  },
  btnSecondary: {
    background: "rgba(255,255,255,0.06)",
    color: "rgba(255,255,255,0.6)",
    border: "1px solid rgba(255,255,255,0.1)",
  },
  spinner: {
    display: "inline-block",
    animation: "spin 1s linear infinite",
  },
  rightPanel: {
    display: "flex",
    flexDirection: "column",
  },
  placeholder: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 48,
    border: "1px dashed rgba(255,255,255,0.06)",
    borderRadius: 16,
    minHeight: 400,
  },
  placeholderIcon: {
    fontSize: 48,
    color: "rgba(0,212,255,0.2)",
    fontFamily: "'Space Mono', monospace",
  },
  placeholderText: {
    fontSize: 16,
    color: "rgba(255,255,255,0.3)",
    textAlign: "center",
  },
  placeholderSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.18)",
    textAlign: "center",
    maxWidth: 280,
    lineHeight: 1.6,
  },
  results: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  urgencyBanner: {
    borderRadius: 10,
    border: "1px solid",
    padding: "12px 18px",
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  urgencyIcon: { fontSize: 18 },
  urgencyLabel: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: "0.12em",
  },
  predCard: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 14,
    padding: 24,
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },
  predLabel: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 10,
    letterSpacing: "0.18em",
    color: "rgba(255,255,255,0.3)",
  },
  predValue: {
    fontSize: 22,
    fontWeight: 500,
    letterSpacing: "-0.01em",
    marginTop: -8,
  },
  metricsRow: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 20,
  },
  metric: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  metricLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.4)",
    letterSpacing: "0.06em",
  },
  metricValue: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 20,
    fontWeight: 700,
    color: "#ffffff",
  },
  progressBar: {
    height: 4,
    background: "rgba(255,255,255,0.08)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
    transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
  },
  metaRow: {
    display: "flex",
    gap: 24,
    paddingTop: 16,
    borderTop: "1px solid rgba(255,255,255,0.06)",
  },
  metaItem: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  metaLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.3)",
    letterSpacing: "0.08em",
  },
  metaValue: {
    fontFamily: "'Space Mono', monospace",
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
  },
  heatmapCard: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 14,
    padding: 24,
    display: "flex",
    flexDirection: "column",
    gap: 14,
  },
  heatmapHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heatmapSub: {
    fontSize: 11,
    color: "rgba(255,255,255,0.3)",
  },
  heatmapImg: {
    width: "100%",
    borderRadius: 10,
    objectFit: "cover",
  },
  heatmapLegend: {
    fontSize: 11,
    color: "rgba(255,255,255,0.3)",
    fontFamily: "'Space Mono', monospace",
    letterSpacing: "0.06em",
    textAlign: "center",
  },
  noHeatmapCard: {
    background: "rgba(48,209,88,0.06)",
    border: "1px solid rgba(48,209,88,0.25)",
    borderRadius: 14,
    padding: 24,
    display: "flex",
    alignItems: "center",
    gap: 16,
  },
  noHeatmapIcon: {
    fontSize: 28,
    color: "#30d158",
    flexShrink: 0,
  },
  noHeatmapTitle: {
    fontSize: 15,
    color: "#e8edf5",
    marginBottom: 4,
  },
  noHeatmapSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.4)",
  },
  toggleRow: {
    display: "flex",
    gap: 8,
    marginBottom: 4,
  },
  toggleBtn: {
    flex: 1,
    padding: "8px 0",
    borderRadius: 8,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)",
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontFamily: "'Space Mono', monospace",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  toggleActive: {
    background: "linear-gradient(135deg, #00d4ff, #0099cc)",
    color: "#080c14",
    border: "1px solid transparent",
    fontWeight: 700,
  },
};
