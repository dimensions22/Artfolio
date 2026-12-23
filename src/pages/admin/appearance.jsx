import { useEffect, useState } from "react";
import { Check, RotateCcw, Palette, Eye } from "lucide-react";
import {
  DEFAULT_THEME,
  applyTheme,
  loadTheme,
  resetTheme,
  saveTheme,
} from "../../utils/themeStorage";

const COLOR_GROUPS = [
  {
    title: "Surfaces",
    description: "Control the background tones used throughout the interface.",
    fields: [
      { key: "bgPrimary", label: "Main background" },
      { key: "bgSecondary", label: "Secondary background" },
      { key: "bgCard", label: "Card background" },
    ],
  },
  {
    title: "Typography",
    description: "Adjust heading and supporting text contrast.",
    fields: [
      { key: "heading", label: "Headings" },
      { key: "textPrimary", label: "Primary text" },
      { key: "textSecondary", label: "Description text" },
      { key: "textMuted", label: "Muted text" },
    ],
  },
  {
    title: "Accent",
    description: "Set the highlight colour for buttons, links and active states.",
    fields: [{ key: "accent", label: "Accent colour" }],
  },
];

function Appearance() {
  const [theme, setTheme] = useState(loadTheme);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const updateColor = (key, value) => {
    setTheme((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    saveTheme(theme);
    setSaved(true);
  };

  const handleReset = () => {
    setTheme(resetTheme());
    setSaved(false);
  };

  return (
    <div className="appearance-page">
      <div className="appearance-heading">
        <div>
          <span className="eyebrow">PERSONALISE YOUR SPACE</span>
          <h1>Design &amp; Appearance</h1>
          <p>Fine-tune the colours used across your Artfolio experience.</p>
        </div>
        <div className="appearance-actions">
          <button className="appearance-reset-button" onClick={handleReset}>
            <RotateCcw size={15} /> Reset
          </button>
          <button className="primary-button appearance-save-button" onClick={handleSave}>
            <Check size={16} /> {saved ? "Saved" : "Save changes"}
          </button>
        </div>
      </div>

      <div className="appearance-layout">
        <div className="appearance-controls">
          {COLOR_GROUPS.map((group) => (
            <section className="appearance-card" key={group.title}>
              <div className="appearance-card-heading">
                <div className="appearance-card-icon"><Palette size={17} /></div>
                <div>
                  <h2>{group.title}</h2>
                  <p>{group.description}</p>
                </div>
              </div>

              <div className="appearance-color-list">
                {group.fields.map((field) => (
                  <label className="appearance-color-row" key={field.key}>
                    <span>{field.label}</span>
                    <span className="appearance-color-input-wrap">
                      <input
                        type="color"
                        value={theme[field.key]}
                        onChange={(event) => updateColor(field.key, event.target.value)}
                        aria-label={`${field.label} colour`}
                      />
                      <input
                        className="appearance-hex-input"
                        type="text"
                        value={theme[field.key].toUpperCase()}
                        maxLength={7}
                        spellCheck="false"
                        aria-label={`${field.label} hex value`}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (/^#[0-9a-fA-F]{6}$/.test(value)) updateColor(field.key, value);
                          else if (value.length <= 7) {
                            setTheme((current) => ({ ...current, [field.key]: value }));
                            setSaved(false);
                          }
                        }}
                        onBlur={() => {
                          if (!/^#[0-9a-fA-F]{6}$/.test(theme[field.key])) {
                            updateColor(field.key, DEFAULT_THEME[field.key]);
                          }
                        }}
                      />
                    </span>
                  </label>
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="appearance-preview-column">
          <section className="appearance-preview-card">
            <div className="appearance-preview-title">
              <span><Eye size={16} /> Live preview</span>
              <span className="appearance-live-dot">LIVE</span>
            </div>
            <div className="appearance-preview" style={{ background: theme.bgPrimary, color: theme.textPrimary }}>
              <div className="appearance-preview-topline" style={{ borderColor: `${theme.textMuted}40` }}>
                <span className="appearance-preview-brand"><i style={{ background: theme.accent }}>A</i> Artfolio</span>
                <span style={{ color: theme.textMuted }}>PORTFOLIO</span>
              </div>
              <div className="appearance-preview-hero-row">
                <div className="appearance-preview-body">
                  <span className="appearance-preview-eyebrow" style={{ color: theme.accent }}>DESIGNER &amp; VISUAL ARTIST</span>
                  <h3 style={{ color: theme.heading }}>Designing with purpose.<br />Creating with feeling.</h3>
                  <p style={{ color: theme.textSecondary }}>A considered visual language, shaped by ideas and imagination.</p>
                  <button style={{ background: theme.accent }}>Explore my work <span>↗</span></button>
                </div>
                <div className="appearance-preview-sphere" style={{ '--preview-sphere-accent': theme.accent }} aria-label="Accent-coloured abstract wireframe sphere">
                  <i className="appearance-preview-orbit orbit-one" />
                  <i className="appearance-preview-orbit orbit-two" />
                  <i className="appearance-preview-orbit orbit-three" />
                  <i className="appearance-preview-sphere-core" />
                </div>
              </div>
              <div className="appearance-preview-project" style={{ background: theme.bgCard, borderColor: `${theme.textMuted}35` }}>
                <div className="appearance-preview-project-art" style={{ background: theme.bgSecondary }}><span style={{ color: theme.accent }}>A</span></div>
                <div><small style={{ color: theme.accent }}>SELECTED WORK</small><strong style={{ color: theme.heading }}>A visual identity</strong><p style={{ color: theme.textSecondary }}>Brand identity / Art direction</p></div>
              </div>
            </div>
            <p className="appearance-preview-note">Changes appear instantly. Save to keep them after refreshing.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default Appearance;
