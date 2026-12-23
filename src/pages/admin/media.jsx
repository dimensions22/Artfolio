import { useEffect, useMemo, useRef, useState } from "react";
import {
  Image as ImageIcon,
  Upload,
  Search,
  Trash2,
  X,
  FileImage,
  HardDrive,
  CalendarDays,
  Maximize2,
} from "lucide-react";
import {
  addMediaItem,
  createMediaUrl,
  deleteMediaItem,
  formatFileSize,
  getMediaItems,
} from "../../utils/mediaStorage";
import { getPlaygroundContent } from "../../utils/playgroundStorage";

function Media() {
  const inputRef = useRef(null);
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const loadItems = async () => {
    setLoading(true);
    setError("");
    try {
      const stored = await getMediaItems();
      // Hide legacy Playground uploads created before assets had collection tags.
      // Their IDs remain owned by Playground and are not shown as Media Gallery items.
      const playground = getPlaygroundContent();
      const playgroundAssetIds = new Set([
        ...playground.artworks.map((item) => item.imageId).filter(Boolean),
        ...playground.albums.map((item) => item.coverImageId).filter(Boolean),
      ]);
      const galleryItems = stored.filter((item) => !playgroundAssetIds.has(item.id));
      setItems(galleryItems.map((item) => ({ ...item, url: createMediaUrl(item.blob) })));
    } catch (loadError) {
      setError(loadError.message || "Unable to load your media library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    return () => {
      items.forEach((item) => item.url && URL.revokeObjectURL(item.url));
    };
    // Load once on mount; URLs are refreshed after each upload/delete.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesQuery = item.name.toLowerCase().includes(query.toLowerCase());
      const matchesFilter =
        filter === "all" ||
        (filter === "images" && item.type.startsWith("image/"));
      return matchesQuery && matchesFilter;
    });
  }, [items, query, filter]);

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const invalid = files.filter((file) => !file.type.startsWith("image/"));
    if (invalid.length) {
      setError("Only image files can be added to the Media Gallery.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      for (const file of files) await addMediaItem(file);
      await loadItems();
    } catch (uploadError) {
      setError(uploadError.message || "An image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMediaItem(deleteTarget.id);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      await loadItems();
    } catch (deleteError) {
      setError(deleteError.message || "Could not delete this image.");
      setDeleteTarget(null);
    }
  };

  return (
    <div className="media-page">
      <div className="media-page-heading">
        <div>
          <span className="eyebrow">ASSET MANAGEMENT</span>
          <h1>Media Gallery</h1>
          <p>Manage the images and visual assets in your Artfolio library.</p>
        </div>
        <button
          className="primary-button media-upload-button"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          <Upload size={16} />
          {uploading ? "Uploading..." : "Upload Media"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={handleUpload}
        />
      </div>

      <div className="media-summary">
        <div className="media-summary-card">
          <span className="media-summary-icon"><ImageIcon size={19} /></span>
          <div><span>Total assets</span><strong>{items.length.toString().padStart(2, "0")}</strong></div>
        </div>
        <div className="media-summary-card">
          <span className="media-summary-icon"><HardDrive size={19} /></span>
          <div><span>Storage used</span><strong>{formatFileSize(items.reduce((sum, item) => sum + item.size, 0))}</strong></div>
        </div>
      </div>

      <div className="media-toolbar">
        <div className="media-search">
          <Search size={17} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search images by filename..."
            aria-label="Search media"
          />
        </div>
        <div className="media-filters" role="group" aria-label="Media filters">
          <button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All Media</button>
          <button className={filter === "images" ? "active" : ""} onClick={() => setFilter("images")}>Images</button>
        </div>
      </div>

      {error && <div className="media-error" role="alert">{error}</div>}

      {loading ? (
        <div className="media-empty"><ImageIcon size={28} /><strong>Loading media library...</strong></div>
      ) : filteredItems.length === 0 ? (
        <div className="media-empty">
          <FileImage size={32} />
          <strong>{items.length ? "No matching images" : "Your media library is empty"}</strong>
          <span>{items.length ? "Try another filename or filter." : "Upload images to start building your library."}</span>
          {!items.length && <button className="secondary-button" onClick={() => inputRef.current?.click()}><Upload size={15} /> Upload your first image</button>}
        </div>
      ) : (
        <div className="media-grid">
          {filteredItems.map((item) => (
            <article className="media-card" key={item.id}>
              <button className="media-card-preview" onClick={() => setSelected(item)} aria-label={`View details for ${item.name}`}>
                <img src={item.url} alt={item.name} />
                <span className="media-preview-overlay"><Maximize2 size={18} /></span>
              </button>
              <div className="media-card-info">
                <strong title={item.name}>{item.name}</strong>
                <span>{item.width && item.height ? `${item.width} × ${item.height} · ` : ""}{formatFileSize(item.size)}</span>
                <button className="icon-button danger-button" onClick={() => setDeleteTarget(item)} aria-label={`Delete ${item.name}`}><Trash2 size={15} /></button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div className="media-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="media-detail-modal" role="dialog" aria-modal="true" aria-label="Image details">
            <div className="media-modal-heading">
              <div><span className="eyebrow">ASSET DETAILS</span><h2>Image Information</h2></div>
              <button className="icon-button" onClick={() => setSelected(null)} aria-label="Close details"><X size={17} /></button>
            </div>
            <div className="media-detail-image"><img src={selected.url} alt={selected.name} /></div>
            <div className="media-detail-list">
              <div><span>Filename</span><strong>{selected.name}</strong></div>
              <div><span>Dimensions</span><strong>{selected.width && selected.height ? `${selected.width} × ${selected.height} px` : "Unavailable"}</strong></div>
              <div><span>File size</span><strong>{formatFileSize(selected.size)}</strong></div>
              <div><span>Uploaded</span><strong>{new Date(selected.createdAt).toLocaleString()}</strong></div>
              <div><span>File type</span><strong>{selected.type || "Unknown"}</strong></div>
            </div>
            <div className="media-modal-actions">
              <button className="secondary-button" onClick={() => setSelected(null)}>Close</button>
              <button className="secondary-button media-delete-action" onClick={() => { setDeleteTarget(selected); setSelected(null); }}><Trash2 size={15} /> Delete Image</button>
            </div>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="media-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setDeleteTarget(null)}>
          <section className="media-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="media-delete-title">
            <div className="media-delete-symbol"><Trash2 size={21} /></div>
            <button className="media-confirm-close" onClick={() => setDeleteTarget(null)} aria-label="Cancel deletion"><X size={17} /></button>
            <h2 id="media-delete-title">Delete this image?</h2>
            <p><strong>{deleteTarget.name}</strong> will be removed from your Media Gallery. This cannot be undone.</p>
            <div className="media-modal-actions">
              <button className="secondary-button" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="media-confirm-delete" onClick={confirmDelete}>Delete Image</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Media;
