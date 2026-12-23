import { useEffect, useMemo, useRef, useState } from "react";
import {
  UserRound, Globe, Database, SlidersHorizontal, Upload, Download,
  Copy, Check, Image as ImageIcon, RotateCcw, Save, AlertCircle
} from "lucide-react";
import "./settings.css";
import { applyAppearancePreference } from "../../utils/themeStorage";
import {
  saveProfilePhoto,
  getProfilePhotoBlob,
  deleteProfilePhoto,
  notifyProfileUpdated,
} from "../../utils/profileStorage";

const STORAGE_KEY = "artfolio_settings";
const DEFAULTS = {
  fullName: "Shivam Kumar Sinha",
  professionalTitle: "Designer & Visual Artist",
  email: "shivam@artfolio.design",
  bio: "Graphic designer, visual artist and visual storyteller. I turn ideas, emotions and imagination into meaningful visual experiences.",
  portfolioName: "Shivam Kumar Sinha — Artfolio",
  portfolioUrl: "https://artfolio.design/shivam-kumar-sinha",
  seoTitle: "Shivam Kumar Sinha | Brand Identity & Visual Art",
  seoDescription: "Selected brand identity, logo design, and visual art case studies by Shivam Kumar Sinha.",
  behance: "https://behance.net/shivamkumarsinha",
  dribbble: "https://dribbble.com/shivamkumarsinha",
  instagram: "https://instagram.com/shivam.artfolio",
  linkedin: "https://linkedin.com/in/shivamkumarsinha",
  inquiries: true,
  weeklyDigest: true,
  featureUpdates: false,
  appearance: "dark",
};

const LOCAL_DATA_KEYS = [
  "artfolio_projects",
  "artfolio_pages_sections_layout",
  "artfolio_theme",
  "artfolio_settings",
];

function readSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function openMediaDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB is not supported in this browser."));
    const request = indexedDB.open("artfolio_media_library", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getMediaMetadata() {
  const db = await openMediaDatabase();
  if (!db.objectStoreNames.contains("assets")) {
    db.close();
    return [];
  }
  return new Promise((resolve, reject) => {
    const request = db.transaction("assets", "readonly").objectStore("assets").getAll();
    request.onsuccess = () => {
      resolve(request.result.map(({ id, name, type, size, width, height, createdAt }) =>
        ({ id, name, type, size, width, height, createdAt })));
      db.close();
    };
    request.onerror = () => { reject(request.error); db.close(); };
  });
}

function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label}
      onClick={() => onChange(!checked)} className={`settings-switch ${checked ? "is-on" : ""}`}>
      <span />
    </button>
  );
}

function SettingsPage() {
  const [form, setForm] = useState(readSettings);
  const [savedForm, setSavedForm] = useState(readSettings);
  const [toast, setToast] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const importRef = useRef(null);
  const toastTimer = useRef(null);

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedForm) || Boolean(pendingPhoto) || removePhoto,
    [form, savedForm, pendingPhoto, removePhoto]
  );

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    getProfilePhotoBlob()
      .then((blob) => {
        if (active && blob) {
          objectUrl = URL.createObjectURL(blob);
          setPhotoPreview(objectUrl);
        }
      })
      .catch((error) => console.error("Could not load profile photo:", error));

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  function notify(message) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  }

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveSettings() {
    try {
      setBusy(true);
      if (pendingPhoto) {
        await saveProfilePhoto(pendingPhoto);
      } else if (removePhoto) {
        await deleteProfilePhoto();
      }

      const settingsToSave = { ...form };
      delete settingsToSave.profilePhoto;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsToSave));
      applyAppearancePreference(form.appearance);
      setSavedForm(settingsToSave);
      setForm(settingsToSave);
      setPendingPhoto(null);
      setRemovePhoto(false);
      notifyProfileUpdated();
      notify("Profile and workspace settings saved.");
    } catch (error) {
      notify(error.message || "Could not save profile settings.");
    } finally {
      setBusy(false);
    }
  }

  function cancelChanges() {
    setForm(savedForm);
    setPendingPhoto(null);
    setRemovePhoto(false);
    getProfilePhotoBlob().then((blob) => {
      setPhotoPreview(blob ? URL.createObjectURL(blob) : "");
    }).catch(() => setPhotoPreview(""));
    notify("Unsaved changes discarded.");
  }

  function resetPhoto() {
    setPendingPhoto(null);
    setRemovePhoto(true);
    setPhotoPreview("");
  }

  function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      notify("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify("Profile photo must be 5 MB or smaller.");
      return;
    }
    if (photoPreview.startsWith("blob:")) URL.revokeObjectURL(photoPreview);
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    setPendingPhoto(file);
    setRemovePhoto(false);
    event.target.value = "";
  }

  async function exportData() {
    setBusy(true);
    try {
      const localData = {};
      LOCAL_DATA_KEYS.forEach((key) => {
        const value = localStorage.getItem(key);
        if (value !== null) localData[key] = value;
      });
      const media = await getMediaMetadata().catch(() => []);
      downloadJson({
        format: "artfolio-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        localData,
        mediaMetadata: media,
        note: "Media file blobs are not included; this export contains media metadata only.",
      }, `artfolio-backup-${new Date().toISOString().slice(0, 10)}.json`);
      notify("Portfolio data export prepared.");
    } catch (error) {
      notify(error.message || "Could not export portfolio data.");
    } finally {
      setBusy(false);
    }
  }

  async function importData(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.format !== "artfolio-backup" || !parsed.localData || typeof parsed.localData !== "object") {
        throw new Error("This file is not a supported Artfolio backup.");
      }
      const allowed = new Set(LOCAL_DATA_KEYS);
      Object.entries(parsed.localData).forEach(([key, value]) => {
        if (allowed.has(key) && typeof value === "string") localStorage.setItem(key, value);
      });
      const restored = readSettings();
      applyAppearancePreference(restored.appearance);
      setForm(restored);
      setSavedForm(restored);
      setPendingPhoto(null);
      setRemovePhoto(false);
      notifyProfileUpdated();
      notify("Backup settings and local data imported. Refresh to reload other modules.");
    } catch (error) {
      notify(error.message || "Could not import this archive.");
    } finally {
      event.target.value = "";
    }
  }

  async function createBackup() {
    await exportData();
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(form.portfolioUrl);
      notify("Portfolio URL copied.");
    } catch {
      notify("Clipboard access is unavailable.");
    }
  }

  return (
    <div className="settings-page">
      <header className="settings-heading">
        <div>
          <div className="settings-eyebrow">WORKSPACE / CONFIGURATION</div>
          <h1>Settings</h1>
          <p>Manage your designer profile, portfolio details and workspace preferences.</p>
        </div>
        <div className="settings-heading-status"><span /> All changes are stored locally</div>
      </header>

      <div className="settings-sections">
        <section className="settings-card">
          <div className="settings-intro">
            <div className="settings-section-title"><UserRound /><h2>Profile</h2></div>
            <p>Your public designer identity displayed across your portfolio, case studies, and contact footer.</p>
          </div>
          <div className="settings-fields">
            <div className="settings-photo-row">
              <div className="settings-photo-info">
                <div className="settings-avatar">
                  {photoPreview ? <img src={photoPreview} alt="Profile preview" /> : <span>{(form.fullName || "S").charAt(0).toUpperCase()}</span>}
                </div>
                <div><strong>Profile Photo</strong><small>JPG, PNG or WebP. Maximum 5 MB.</small></div>
              </div>
              <div className="settings-inline-actions">
                <label className="settings-btn settings-photo-picker">
                  <ImageIcon size={15} /> Change Photo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label="Choose profile photo"
                    onChange={choosePhoto}
                  />
                </label>
                <button className="settings-text-btn" onClick={resetPhoto}>Remove</button>
              </div>
            </div>
            <div className="settings-grid two">
              <Field label="Full Name" value={form.fullName} onChange={(v) => update("fullName", v)} />
              <Field label="Professional Title" value={form.professionalTitle} onChange={(v) => update("professionalTitle", v)} />
            </div>
            <Field label="Email Address" type="email" value={form.email} onChange={(v) => update("email", v)} />
            <Field label="Short Biography" multiline value={form.bio} onChange={(v) => update("bio", v)} />
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-intro">
            <div className="settings-section-title"><Globe /><h2>Portfolio Settings</h2></div>
            <p>Configure your public portfolio address, search engine metadata, and social profile links.</p>
          </div>
          <div className="settings-fields">
            <div className="settings-grid two">
              <Field label="Portfolio Name" value={form.portfolioName} onChange={(v) => update("portfolioName", v)} />
              <div className="settings-field">
                <label>Portfolio URL</label>
                <div className="settings-url-row"><input value={form.portfolioUrl} onChange={(e) => update("portfolioUrl", e.target.value)} /><button className="settings-btn compact" onClick={copyUrl}><Copy size={14}/> Copy</button></div>
              </div>
            </div>
            <Field label="SEO Title" value={form.seoTitle} onChange={(v) => update("seoTitle", v)} />
            <Field label="SEO Description" multiline value={form.seoDescription} onChange={(v) => update("seoDescription", v)} />
            <div className="settings-field"><label>Social Media Links</label></div>
            <div className="settings-grid two">
              <Field label="Behance" value={form.behance} onChange={(v) => update("behance", v)} />
              <Field label="Dribbble" value={form.dribbble} onChange={(v) => update("dribbble", v)} />
              <Field label="Instagram" value={form.instagram} onChange={(v) => update("instagram", v)} />
              <Field label="LinkedIn" value={form.linkedin} onChange={(v) => update("linkedin", v)} />
            </div>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-intro">
            <div className="settings-section-title"><Database /><h2>Data Management</h2></div>
            <p>Export your projects and media metadata, import an archive, or create a manual backup.</p>
          </div>
          <div className="settings-fields">
            <div className="settings-data-grid">
              <DataAction title="Export Portfolio Data" description="Download projects, theme settings, page structure and media metadata as a portable JSON bundle." button="Export Data" icon={<Download size={16}/>} onClick={exportData} disabled={busy}/>
              <DataAction title="Import Portfolio Data" description="Restore supported Artfolio local data from a previously exported JSON archive." button="Import Archive" icon={<Upload size={16}/>} onClick={() => importRef.current?.click()}/>
              <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={importData}/>
            </div>
            <div className="settings-backup-row">
              <div><strong>Backup &amp; Restore</strong><small>Last snapshot: created when you export a backup.</small></div>
              <button className="settings-btn" onClick={createBackup} disabled={busy}><Download size={15}/> Create Backup</button>
            </div>
            <div className="settings-note"><AlertCircle size={16}/><span>Media images themselves are stored separately in browser IndexedDB. This JSON export includes media metadata, not the original image files.</span></div>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-intro">
            <div className="settings-section-title"><SlidersHorizontal /><h2>Account Preferences</h2></div>
            <p>Manage the notifications associated with your portfolio activity.</p>
          </div>
          <div className="settings-fields">
            <div className="settings-pref-list">
              <Preference title="Project & Client Inquiries" description="Receive email alerts when visitors submit a contact request." checked={form.inquiries} onChange={(v) => update("inquiries", v)}/>
              <Preference title="Weekly Portfolio Digest" description="Summary of case study views and top-performing projects." checked={form.weeklyDigest} onChange={(v) => update("weeklyDigest", v)}/>
              <Preference title="Artfolio Feature Updates" description="Occasional notes on new themes and publishing tools." checked={form.featureUpdates} onChange={(v) => update("featureUpdates", v)}/>
            </div>
          </div>
        </section>
      </div>

      <div className="settings-actions">
        <span className="settings-unsaved">{dirty ? "You have unsaved changes" : "All changes saved"}</span>
        <button className="settings-btn" onClick={cancelChanges} disabled={!dirty}><RotateCcw size={15}/> Cancel Changes</button>
        <button className="settings-btn primary" onClick={saveSettings} disabled={!dirty}><Save size={15}/> Save Changes</button>
      </div>

      {toast && <div className="settings-toast" role="status"><Check size={17}/>{toast}</div>}
    </div>
  );
}

function Field({ label, value, onChange, type = "text", multiline = false }) {
  return <div className="settings-field"><label>{label}</label>{multiline
    ? <textarea rows={3} value={value || ""} onChange={(e) => onChange(e.target.value)} />
    : <input type={type} value={value || ""} onChange={(e) => onChange(e.target.value)} />}</div>;
}

function DataAction({ title, description, button, icon, onClick, disabled = false }) {
  return <div className="settings-data-action"><div><strong>{title}</strong><p>{description}</p></div><button className="settings-btn" onClick={onClick} disabled={disabled}>{icon}{button}</button></div>;
}

function Preference({ title, description, checked, onChange }) {
  return <div className="settings-preference"><div><strong>{title}</strong><small>{description}</small></div><Switch checked={checked} onChange={onChange} label={title}/></div>;
}

export default SettingsPage;
