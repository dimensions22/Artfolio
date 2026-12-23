import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Pencil, Trash2, X, ImagePlus, Images, Eye, EyeOff, ChevronUp, ChevronDown, Layers3 } from "lucide-react";
import {
  deleteAlbum, deleteArtwork, getPlaygroundContent, getPlaygroundImageUrl,
  movePlaygroundItem, PLAYGROUND_CATEGORIES, saveAlbum, saveArtwork, savePlaygroundImage,
} from "../../utils/playgroundStorage";
import "./playground.css";

const emptyArtwork = { title: "", description: "", category: PLAYGROUND_CATEGORIES[0], imageId: "", published: false, featured: false };
const emptyAlbum = { title: "", description: "", coverImageId: "", artworkIds: [], published: false, featured: false };

function Playground() {
  const [content, setContent] = useState(getPlaygroundContent);
  const [tab, setTab] = useState("artworks");
  const [category, setCategory] = useState("All");
  const [editor, setEditor] = useState(null);
  const [draft, setDraft] = useState(emptyArtwork);
  const [imagePreview, setImagePreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const fileRef = useRef(null);

  const refresh = () => setContent(getPlaygroundContent());
  useEffect(() => {
    window.addEventListener("artfolio:playground-updated", refresh);
    return () => window.removeEventListener("artfolio:playground-updated", refresh);
  }, []);

  useEffect(() => {
    let active = true;
    let url = "";
    const assetId = editor?.type === "album" ? draft.coverImageId : draft.imageId;
    if (assetId) getPlaygroundImageUrl(assetId).then((next) => {
      if (!active) { if (next) URL.revokeObjectURL(next); return; }
      url = next; setImagePreview(next);
    }).catch(() => setImagePreview(""));
    else setImagePreview("");
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [editor, draft.imageId, draft.coverImageId]);

  const filteredArtworks = useMemo(() => content.artworks.filter((item) => category === "All" || item.category === category), [content.artworks, category]);
  const openNewArtwork = () => { setDraft({ ...emptyArtwork }); setEditor({ type: "artwork" }); setError(""); };
  const openEditArtwork = (item) => { setDraft({ ...item }); setEditor({ type: "artwork", id: item.id }); setError(""); };
  const openNewAlbum = () => { setDraft({ ...emptyAlbum }); setEditor({ type: "album" }); setError(""); };
  const openEditAlbum = (item) => { setDraft({ ...item }); setEditor({ type: "album", id: item.id }); setError(""); };

  const handleImage = async (event) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    setBusy(true); setError("");
    try {
      const imageId = await savePlaygroundImage(file);
      setDraft((current) => editor.type === "album" ? { ...current, coverImageId: imageId } : { ...current, imageId });
    } catch (uploadError) { setError(uploadError.message || "Could not save this image."); }
    finally { setBusy(false); }
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!draft.title.trim()) { setError("Please enter a title."); return; }
    if (editor.type === "artwork" && !draft.imageId) { setError("Please add an artwork image."); return; }
    if (editor.type === "album" && !draft.coverImageId) { setError("Please add an album cover image."); return; }
    if (editor.type === "artwork") saveArtwork({ ...draft, title: draft.title.trim() });
    else saveAlbum({ ...draft, title: draft.title.trim() });
    refresh(); setEditor(null);
  };

  const togglePublished = (type, item) => {
    if (type === "album") saveAlbum({ ...item, published: !item.published });
    else saveArtwork({ ...item, published: !item.published });
    refresh();
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "album") deleteAlbum(deleteTarget.item.id);
    else deleteArtwork(deleteTarget.item.id);
    refresh(); setDeleteTarget(null);
  };

  return <div className="playground-admin-page">
    <header className="playground-admin-heading">
      <div><span className="eyebrow">CREATIVE CONTENT</span><h1>Playground Manager</h1><p>Manage your personal artwork, studies, visual experiments and collections.</p></div>
      <button className="primary-button" onClick={tab === "albums" ? openNewAlbum : openNewArtwork}><Plus size={17}/>{tab === "albums" ? "Create Album" : "Add Artwork"}</button>
    </header>

    <section className="playground-stats">
      <div><span>Artworks</span><strong>{content.artworks.length.toString().padStart(2, "0")}</strong></div>
      <div><span>Albums</span><strong>{content.albums.length.toString().padStart(2, "0")}</strong></div>
      <div><span>Published</span><strong>{[...content.artworks, ...content.albums].filter((item) => item.published).length.toString().padStart(2, "0")}</strong></div>
    </section>

    <div className="playground-manager-toolbar">
      <div className="playground-manager-tabs"><button className={tab === "artworks" ? "active" : ""} onClick={() => setTab("artworks")}><Images size={16}/> Artworks</button><button className={tab === "albums" ? "active" : ""} onClick={() => setTab("albums")}><Layers3 size={16}/> Albums</button></div>
      {tab === "artworks" && <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter artwork category"><option>All</option>{PLAYGROUND_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select>}
    </div>

    {tab === "artworks" ? <div className="playground-manager-grid">{filteredArtworks.map((item, index) => <ArtworkCard key={item.id} item={item} index={index} total={filteredArtworks.length} onEdit={() => openEditArtwork(item)} onDelete={() => setDeleteTarget({ type: "artwork", item })} onToggle={() => togglePublished("artwork", item)} onMove={(direction) => { movePlaygroundItem("artwork", item.id, direction); refresh(); }}/>)}</div> : <div className="playground-manager-grid">{content.albums.map((item, index) => <AlbumCard key={item.id} item={item} artworks={content.artworks} index={index} total={content.albums.length} onEdit={() => openEditAlbum(item)} onDelete={() => setDeleteTarget({ type: "album", item })} onToggle={() => togglePublished("album", item)} onMove={(direction) => { movePlaygroundItem("album", item.id, direction); refresh(); }}/>)}</div>}

    {((tab === "artworks" && filteredArtworks.length === 0) || (tab === "albums" && content.albums.length === 0)) && <div className="playground-manager-empty"><ImagePlus size={30}/><strong>{tab === "albums" ? "No albums yet" : "Your Playground is ready"}</strong><span>{tab === "albums" ? "Create an album to group related artwork." : "Add your first artwork to start building your collection."}</span><button className="secondary-button" onClick={tab === "albums" ? openNewAlbum : openNewArtwork}><Plus size={15}/> {tab === "albums" ? "Create your first album" : "Add your first artwork"}</button></div>}

    {editor && <div className="playground-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setEditor(null)}><form className="playground-editor-modal" onSubmit={handleSave}>
      <div className="playground-modal-heading"><div><span className="eyebrow">{editor.id ? "EDIT CONTENT" : "NEW CONTENT"}</span><h2>{editor.type === "album" ? (editor.id ? "Edit Album" : "Create Album") : (editor.id ? "Edit Artwork" : "Add Artwork")}</h2></div><button type="button" className="icon-button" onClick={() => setEditor(null)} aria-label="Close"><X size={18}/></button></div>
      <label>Title<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder={editor.type === "album" ? "Album title" : "Artwork title"} maxLength={100}/></label>
      <label>Description<textarea value={draft.description || ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Write a short description..." rows={4}/></label>
      {editor.type === "artwork" && <label>Category<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{PLAYGROUND_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>}
      <div className="playground-image-field"><span>{editor.type === "album" ? "Album cover" : "Artwork image"}</span><div className={`playground-image-picker-wrap${imagePreview ? " has-image" : ""}`}><button type="button" className="playground-image-picker" onClick={() => fileRef.current?.click()}>{imagePreview ? <img src={imagePreview} alt="Selected preview"/> : <><ImagePlus size={23}/><span>Choose image</span><small>Any image dimensions or aspect ratio</small></>}</button>{imagePreview && <button type="button" className="playground-image-remove" onClick={() => { setDraft((current) => editor.type === "album" ? { ...current, coverImageId: "" } : { ...current, imageId: "" }); setImagePreview(""); if (fileRef.current) fileRef.current.value = ""; }}><X size={14}/> Remove image</button>}</div><input ref={fileRef} type="file" accept="image/*" hidden onChange={handleImage}/><small className="playground-image-help">Images are displayed without cropping, regardless of their aspect ratio. Choose another image at any time.</small></div>
      {editor.type === "album" && <fieldset className="playground-album-selection"><legend>Artwork in this album</legend>{content.artworks.length ? content.artworks.map((artwork) => <label key={artwork.id}><input type="checkbox" checked={(draft.artworkIds || []).includes(artwork.id)} onChange={(event) => setDraft({ ...draft, artworkIds: event.target.checked ? [...(draft.artworkIds || []), artwork.id] : (draft.artworkIds || []).filter((id) => id !== artwork.id) })}/>{artwork.title}</label>) : <span>Add artworks first, then you can group them here.</span>}</fieldset>}
      <div className="playground-editor-toggles"><label><input type="checkbox" checked={!!draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })}/> Published</label><label><input type="checkbox" checked={!!draft.featured} onChange={(event) => setDraft({ ...draft, featured: event.target.checked })}/> Feature on homepage</label></div>
      {error && <p className="playground-form-error" role="alert">{error}</p>}
      <div className="playground-modal-actions"><button type="button" className="secondary-button" onClick={() => setEditor(null)}>Cancel</button><button type="submit" className="primary-button" disabled={busy}>{busy ? "Saving image..." : "Save changes"}</button></div>
    </form></div>}

    {deleteTarget && <div className="playground-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}><section className="playground-delete-modal"><button className="icon-button" onClick={() => setDeleteTarget(null)} aria-label="Close"><X size={17}/></button><h2>Delete {deleteTarget.type}?</h2><p>This will remove <strong>{deleteTarget.item.title}</strong> from Playground Manager. The image remains in your Media Gallery.</p><div className="playground-modal-actions"><button className="secondary-button" onClick={() => setDeleteTarget(null)}>Cancel</button><button className="danger-button" onClick={confirmDelete}><Trash2 size={15}/> Delete</button></div></section></div>}
  </div>;
}

function ArtworkCard({ item, index, total, onEdit, onDelete, onToggle, onMove }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let active = true; let current = ""; getPlaygroundImageUrl(item.imageId).then((value) => { if (active) { current = value; setUrl(value); } else if (value) URL.revokeObjectURL(value); }); return () => { active = false; if (current) URL.revokeObjectURL(current); }; }, [item.imageId]);
  return <article className="playground-manager-card"><div className="playground-manager-card-image">{url ? <img src={url} alt={item.title}/> : <span>No image</span>}<span className={`playground-publish-pill ${item.published ? "is-published" : ""}`}>{item.published ? "Published" : "Draft"}</span></div><div className="playground-manager-card-body"><span className="playground-card-category">{item.category}</span><h3>{item.title}</h3><p>{item.description || "No description added."}</p><div className="playground-card-footer"><button type="button" onClick={onToggle}>{item.published ? <EyeOff size={15}/> : <Eye size={15}/>} {item.published ? "Unpublish" : "Publish"}</button><div><button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up"><ChevronUp size={16}/></button><button type="button" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Move down"><ChevronDown size={16}/></button><button type="button" onClick={onEdit} aria-label={`Edit ${item.title}`} title="Edit artwork"><Pencil size={17}/></button><button type="button" onClick={onDelete} aria-label={`Delete ${item.title}`} title="Delete artwork"><Trash2 size={17}/></button></div></div></div></article>;
}

function AlbumCard({ item, artworks, index, total, onEdit, onDelete, onToggle, onMove }) {
  const [url, setUrl] = useState("");
  useEffect(() => { let active = true; let current = ""; getPlaygroundImageUrl(item.coverImageId).then((value) => { if (active) { current = value; setUrl(value); } else if (value) URL.revokeObjectURL(value); }); return () => { active = false; if (current) URL.revokeObjectURL(current); }; }, [item.coverImageId]);
  const count = (item.artworkIds || []).filter((id) => artworks.some((artwork) => artwork.id === id)).length;
  return <article className="playground-manager-card"><div className="playground-manager-card-image">{url ? <img src={url} alt={item.title}/> : <span>No cover image</span>}<span className={`playground-publish-pill ${item.published ? "is-published" : ""}`}>{item.published ? "Published" : "Draft"}</span></div><div className="playground-manager-card-body"><span className="playground-card-category">ALBUM · {count} {count === 1 ? "ARTWORK" : "ARTWORKS"}</span><h3>{item.title}</h3><p>{item.description || "No description added."}</p><div className="playground-card-footer"><button type="button" onClick={onToggle}>{item.published ? <EyeOff size={15}/> : <Eye size={15}/>} {item.published ? "Unpublish" : "Publish"}</button><div><button type="button" disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up"><ChevronUp size={16}/></button><button type="button" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Move down"><ChevronDown size={16}/></button><button type="button" onClick={onEdit} aria-label={`Edit ${item.title}`} title="Edit album"><Pencil size={17}/></button><button type="button" onClick={onDelete} aria-label={`Delete ${item.title}`} title="Delete album"><Trash2 size={17}/></button></div></div></div></article>;
}

export default Playground;
