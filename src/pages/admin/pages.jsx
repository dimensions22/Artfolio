import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown, ArrowUp, Check, Eye, ExternalLink, Layers3, Pencil,
  RotateCcw, Save, X, LayoutList
} from "lucide-react";
import "./pages.css";

const DEFAULT_SECTIONS = [
  { id: "hero", name: "Hero", desc: "Headline, wireframe sphere, and primary portfolio introduction.", visible: true },
  { id: "featured", name: "Featured Projects", desc: "Selected case studies including Phoenix Fitness, Castrol, and Palestra.", visible: true },
  { id: "about", name: "About", desc: "Shivam Kumar Sinha portrait, introduction, and creative disciplines.", visible: true },
  { id: "playground", name: "Art & Playground", desc: "Personal artwork, illustrations, and visual experiments gallery.", visible: true },
  { id: "approach", name: "Creative Approach", desc: "Four-step rhythm: Explore, Experiment, Refine, Create.", visible: true },
  { id: "contact", name: "Contact", desc: "Collaboration invitation, email copy action, and social links.", visible: true },
];

const DEFAULT_PAGES = [
  { id: "home", name: "Home", slug: "/", desc: "Primary public portfolio landing page.", visible: true },
  { id: "work", name: "Work", slug: "/work", desc: "Case studies and selected client projects.", visible: true },
  { id: "about", name: "About", slug: "/about", desc: "Biography, studio practice, and capabilities.", visible: true },
  { id: "contact", name: "Contact", slug: "/contact", desc: "Commission inquiries and direct contact details.", visible: true },
];

const STORAGE_KEY = "artfolio_pages_sections_layout";
const PREVIEW_DRAFT_KEY = "artfolio_pages_sections_preview_draft";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readSavedLayout() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.sections) && Array.isArray(saved.pages)) return saved;
  } catch {
    // Use the Stitch defaults when saved data is unavailable or invalid.
  }
  return { sections: clone(DEFAULT_SECTIONS), pages: clone(DEFAULT_PAGES) };
}

function Toggle({ checked, label, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`ps-toggle ${checked ? "is-on" : ""}`}
    >
      <span />
    </button>
  );
}

function Pages() {
  const initial = useMemo(readSavedLayout, []);
  const [sections, setSections] = useState(initial.sections);
  const [pages, setPages] = useState(initial.pages);
  const [saved, setSaved] = useState(true);
  const [toast, setToast] = useState("");
  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [dragIndex, setDragIndex] = useState(null);

  const visibleSections = sections.filter((item) => item.visible).length;
  const visiblePages = pages.filter((item) => item.visible).length;

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function updateSections(next) {
    setSections(next);
    setSaved(false);
  }

  function updatePages(next) {
    setPages(next);
    setSaved(false);
  }

  function moveSection(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updateSections(next);
    setToast(`Moved "${item.name}"`);
  }

  function toggleSection(index) {
    const next = sections.map((item, i) => i === index ? { ...item, visible: !item.visible } : item);
    updateSections(next);
  }

  function togglePage(index) {
    const next = pages.map((item, i) => i === index ? { ...item, visible: !item.visible } : item);
    updatePages(next);
  }

  function openEditor(kind, index) {
    const item = kind === "section" ? sections[index] : pages[index];
    setEditing({ kind, index });
    setEditName(item.name);
    setEditDesc(item.desc);
  }

  function saveEditor() {
    if (!editing) return;
    const apply = (items) => items.map((item, index) =>
      index === editing.index
        ? { ...item, name: editName.trim() || item.name, desc: editDesc.trim() || item.desc }
        : item
    );
    if (editing.kind === "section") updateSections(apply(sections));
    else updatePages(apply(pages));
    setEditing(null);
    setToast("Content updated");
  }

  function saveLayout() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sections, pages }));
    window.dispatchEvent(new Event("artfolio:pages-layout-updated"));
    window.dispatchEvent(new CustomEvent("artfolio:pages-sections-updated"));
    setSaved(true);
    setToast("Portfolio layout and visibility settings saved");
  }


  function previewPortfolio() {
    localStorage.setItem(PREVIEW_DRAFT_KEY, JSON.stringify({ sections, pages }));
    window.open("/?pages-preview=1", "_blank", "noopener,noreferrer");
  }

  function handleDrop(index) {
    if (dragIndex === null || dragIndex === index) return;
    const next = [...sections];
    const [item] = next.splice(dragIndex, 1);
    next.splice(index, 0, item);
    updateSections(next);
    setDragIndex(null);
    setToast(`Moved "${item.name}"`);
  }

  function resetLayout() {
    setSections(clone(DEFAULT_SECTIONS));
    setPages(clone(DEFAULT_PAGES));
    setSaved(false);
    setToast("Layout reset to the default order. Save to keep these changes.");
  }

  return (
    <div className="pages-settings">
      <div className="ps-heading">
        <div>
          <span className="ps-eyebrow">PORTFOLIO STRUCTURE</span>
          <h1>Pages &amp; Sections</h1>
          <p>Manage the content and structure of your public portfolio.</p>
        </div>
        <div className="ps-actions">
          <button className="ps-button ps-button-muted" onClick={resetLayout}><RotateCcw size={16} /> Reset Layout</button>
          <button className="ps-button ps-button-muted" onClick={previewPortfolio}><ExternalLink size={16} /> Preview Portfolio</button>
          <button className="ps-button ps-button-primary" onClick={saveLayout}><Save size={16} /> Save Changes</button>
        </div>
      </div>

      <div className="ps-workspace">
        <div className="ps-left-column">
          <section className="ps-panel">
            <div className="ps-panel-heading">
              <div className="ps-panel-title">
                <LayoutList size={20} />
                <div><h2>Homepage Sections</h2><p>Reorder sections or toggle visibility to shape your public homepage flow.</p></div>
              </div>
              <span className="ps-count">{visibleSections} of {sections.length} Visible</span>
            </div>

            <div className="ps-section-list">
              {sections.map((section, index) => (
                <article key={section.id} draggable onDragStart={() => setDragIndex(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => handleDrop(index)} onDragEnd={() => setDragIndex(null)} className={`ps-section-row ${dragIndex === index ? "is-dragging" : ""}`}>
                  <div className="ps-section-copy">
                    <span className="ps-drag-mark" title="Drag to reorder" aria-label="Drag to reorder">⠿</span>
                    <div className="ps-section-text">
                      <div className="ps-item-title">{section.name} {!section.visible && <span className="ps-hidden-badge">Hidden</span>}</div>
                      <p>{section.desc}</p>
                    </div>
                  </div>
                  <div className="ps-row-actions">
                    <div className="ps-order-controls">
                      <button aria-label={`Move ${section.name} up`} disabled={index === 0} onClick={() => moveSection(index, -1)}><ArrowUp size={15} /></button>
                      <button aria-label={`Move ${section.name} down`} disabled={index === sections.length - 1} onClick={() => moveSection(index, 1)}><ArrowDown size={15} /></button>
                    </div>
                    <button className="ps-edit-button" onClick={() => openEditor("section", index)}><Pencil size={13} /> Edit</button>
                    <Toggle checked={section.visible} label={`Toggle ${section.name} visibility`} onChange={() => toggleSection(index)} />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="ps-panel">
            <div className="ps-panel-heading">
              <div className="ps-panel-title">
                <Layers3 size={20} />
                <div><h2>Page Management</h2><p>Control which top-level pages are published in your portfolio navigation.</p></div>
              </div>
              <span className="ps-count">{visiblePages} Active Pages</span>
            </div>
            <div className="ps-page-grid">
              {pages.map((page, index) => (
                <article className="ps-page-card" key={page.id}>
                  <div className="ps-page-card-top">
                    <div>
                      <div className="ps-page-title">{page.name} <code>{page.slug}</code></div>
                      <p>{page.desc}</p>
                    </div>
                    <Toggle checked={page.visible} label={`Toggle ${page.name} page visibility`} onChange={() => togglePage(index)} />
                  </div>
                  <div className="ps-page-card-bottom">
                    <span className={page.visible ? "ps-published" : "ps-hidden"}>{page.visible ? "Published" : "Hidden"}</span>
                    <button className="ps-edit-button" onClick={() => openEditor("page", index)}><Pencil size={13} /> Edit Content</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        <aside className="ps-preview-column">
          <section className="ps-panel ps-preview-panel">
            <div className="ps-preview-heading">
              <div><span className="ps-live-dot" /><h2>Live Preview</h2></div>
              <span>Real-Time Structure</span>
            </div>
            <div className="ps-browser">
              <div className="ps-browser-bar"><div><i /><i /><i /></div><span>artfolio.design/shivam-kumar-sinha</span><b>{saved ? "Saved" : "Unsaved changes"}</b></div>
              <div className="ps-preview-nav">
                <div className="ps-preview-brand"><span>A</span> Artfolio</div>
                <nav>{pages.filter((page) => page.visible).map((page) => <span key={page.id}>{page.name}</span>)}</nav>
              </div>
              <div className="ps-preview-sections">
                {sections.filter((section) => section.visible).map((section) => (
                  <div className={`ps-preview-card ps-preview-${section.id}`} key={section.id}>
                    {section.id === "hero" ? <><small>HERO</small><strong>DESIGNING WITH PURPOSE.</strong><span>Wireframe sphere &amp; CTA buttons</span><b className="ps-preview-orbit" /></> :
                    section.id === "featured" ? <><strong>{section.name}</strong><small>3 PROJECTS</small><div className="ps-preview-thumbs"><i>PHOENIX</i><i>CASTROL</i><i>PALESTRA</i></div></> :
                    section.id === "about" ? <><strong>{section.name}</strong><span>Shivam Kumar Sinha — Visual Storyteller</span></> :
                    section.id === "playground" ? <><strong>{section.name}</strong><small>4 STUDIES</small><div className="ps-preview-art"><i /><i /></div></> :
                    section.id === "approach" ? <><strong>{section.name}</strong><div className="ps-steps"><i>Explore</i><i>Experiment</i><i>Refine</i><i>Create</i></div></> :
                    <><strong>{section.name}</strong><span>Have an idea? Let’s create something meaningful.</span><b>CONTACT</b></>}
                  </div>
                ))}
                {visibleSections === 0 && <div className="ps-preview-empty">All homepage sections are hidden.</div>}
              </div>
            </div>
            <div className="ps-preview-footer"><span>Reflects section order and visibility.</span><button onClick={saveLayout}>Save Changes</button></div>
          </section>
        </aside>
      </div>

      {editing && <div className="ps-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setEditing(null)}>
        <section className="ps-modal" role="dialog" aria-modal="true" aria-labelledby="ps-modal-title">
          <div className="ps-modal-heading"><h2 id="ps-modal-title">Edit {editName || "Content"}</h2><button onClick={() => setEditing(null)} aria-label="Close"><X size={18} /></button></div>
          <label>Title<input value={editName} onChange={(event) => setEditName(event.target.value)} /></label>
          <label>Description<textarea rows="3" value={editDesc} onChange={(event) => setEditDesc(event.target.value)} /></label>
          <div className="ps-modal-actions"><button className="ps-button ps-button-muted" onClick={() => setEditing(null)}>Cancel</button><button className="ps-button ps-button-primary" onClick={saveEditor}><Check size={16} /> Update</button></div>
        </section>
      </div>}

      {toast && <div className="ps-toast" role="status"><Check size={17} /> {toast}</div>}
    </div>
  );
}

export default Pages;
