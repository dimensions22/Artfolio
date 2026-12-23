import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { getPlaygroundContent, getPlaygroundImageUrl } from "../../utils/playgroundStorage";
import "./playground-public.css";

function usePlaygroundContent() {
  const [content, setContent] = useState(getPlaygroundContent);
  useEffect(() => {
    const refresh = () => setContent(getPlaygroundContent());
    window.addEventListener("artfolio:playground-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("artfolio:playground-updated", refresh); window.removeEventListener("storage", refresh); };
  }, []);
  return content;
}

function useImage(assetId) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true; let current = "";
    if (assetId) getPlaygroundImageUrl(assetId).then((value) => { if (active) { current = value; setUrl(value); } else if (value) URL.revokeObjectURL(value); }).catch(() => setUrl(""));
    else setUrl("");
    return () => { active = false; if (current) URL.revokeObjectURL(current); };
  }, [assetId]);
  return url;
}

function PublicArtworkCard({ item }) {
  const image = useImage(item.imageId);
  return <Link className="public-playground-gallery-card" to={`/artwork/${item.id}`}><div>{image && <img src={image} alt={item.title}/>}</div><span>{item.category}</span><h2>{item.title}</h2><p>{item.description}</p></Link>;
}

function PublicAlbumCard({ item, artworks }) {
  const image = useImage(item.coverImageId);
  return <Link className="public-playground-gallery-card" to={`/album/${item.id}`}><div>{image && <img src={image} alt={item.title}/>}</div><span>ALBUM · {(item.artworkIds || []).length} ARTWORKS</span><h2>{item.title}</h2><p>{item.description}</p></Link>;
}

export function PlaygroundGallery() {
  const content = usePlaygroundContent();
  const artworks = content.artworks.filter((item) => item.published);
  const albums = content.albums.filter((item) => item.published);
  return <main className="public-playground-page"><header><Link to="/" className="public-playground-back"><ArrowLeft size={16}/> Back to portfolio</Link><span className="public-eyebrow">THE PLAYGROUND</span><h1>Art, studies & visual experiments.</h1><p>A collection of self-initiated explorations beyond client briefs.</p></header>
    {albums.length > 0 && <section><h2>Albums</h2><div className="public-playground-gallery-grid">{albums.map((item) => <PublicAlbumCard key={item.id} item={item} artworks={artworks}/>)}</div></section>}
    <section><h2>All Artwork</h2>{artworks.length ? <div className="public-playground-gallery-grid">{artworks.map((item) => <PublicArtworkCard key={item.id} item={item}/>)}</div> : <p>Artwork will appear here soon.</p>}</section>
  </main>;
}

export function ArtworkDetail() {
  const { id } = useParams(); const content = usePlaygroundContent();
  const item = content.artworks.find((artwork) => artwork.id === id && artwork.published);
  const image = useImage(item?.imageId);
  if (!item) return <main className="public-playground-page"><Link to="/playground" className="public-playground-back"><ArrowLeft size={16}/> Back to Playground</Link><h1>Artwork not found</h1></main>;
  return <main className="public-playground-detail"><Link to="/playground" className="public-playground-back"><ArrowLeft size={16}/> Back to Playground</Link><div className="public-playground-detail-image">{image && <img src={image} alt={item.title}/>}</div><div className="public-playground-detail-copy"><span className="public-eyebrow">{item.category}</span><h1>{item.title}</h1><p>{item.description || ""}</p></div></main>;
}

export function AlbumDetail() {
  const { id } = useParams(); const content = usePlaygroundContent();
  const navigate = useNavigate();
  const album = content.albums.find((item) => item.id === id && item.published);
  const artworks = album ? (album.artworkIds || []).map((artworkId) => content.artworks.find((item) => item.id === artworkId && item.published)).filter(Boolean) : [];
  const cover = useImage(album?.coverImageId);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [returning, setReturning] = useState(false);
  const returnTimer = useRef(null);
  const selectedArtwork = artworks[selectedIndex] || artworks[0];
  const selectedImage = useImage(selectedArtwork?.imageId);
  useEffect(() => () => { if (returnTimer.current) window.clearTimeout(returnTimer.current); }, []);
  const returnToAlbums = () => {
    if (returning) return;
    setReturning(true);
    returnTimer.current = window.setTimeout(() => {
      sessionStorage.removeItem("artfolio_active_vinyl_album");
      navigate("/", { state: { vinylReturned: true } });
    }, 2700);
  };
  if (!album) return <main className="public-playground-page"><Link to="/playground" className="public-playground-back"><ArrowLeft size={16}/> Back to Playground</Link><h1>Album not found</h1></main>;
  return <main className="public-playground-page public-album-experience">
    <button type="button" onClick={returnToAlbums} className="public-playground-back public-playground-back-button"><ArrowLeft size={16}/> Back to albums</button>
    <header className="public-playground-album-header">{cover && <img src={cover} alt={album.title}/>}<div><span className="public-eyebrow">ARTWORK COLLECTION · {artworks.length} TRACKS</span><h1>{album.title}</h1><p>{album.description}</p></div></header>
    <section><h2>In this collection</h2><div className="public-playground-gallery-grid">{artworks.map((item, index) => <Link key={item.id} to={`/artwork/${item.id}`} className="public-playground-gallery-card public-album-track-card"><ArtworkTrackImage item={item}/><span>DISC {String(index + 1).padStart(2, "0")}</span><h2>{item.title}</h2><p>{item.description}</p></Link>)}</div>{!artworks.length && <p>No published artwork in this album yet.</p>}</section>
    {returning && <div className="artfolio-vinyl-launch is-returning" role="status" aria-live="polite"><div className="artfolio-vinyl-launch-copy"><span className="public-eyebrow">BACK IN THE COLLECTION</span><h2>{album.title}</h2><p>Returning the record to its sleeve...</p></div><div className="artfolio-vinyl-player"><div className="artfolio-vinyl-player-platter"><div className="artfolio-vinyl-record" style={{ backgroundImage: `url(${selectedImage || cover || ""})` }}><span className="artfolio-vinyl-record-label"/></div></div><div className="artfolio-vinyl-spindle"/><div className="artfolio-vinyl-tonearm"><span/></div><div className="artfolio-vinyl-player-controls"><i/><i/><i/></div><div className="artfolio-return-sleeve" style={{ backgroundImage: `url(${cover || ""})` }}/></div></div>}
  </main>;
}

function ArtworkTrackImage({ item }) {
  const image = useImage(item.imageId);
  return <div>{image && <img src={image} alt={item.title}/>}</div>;
}
