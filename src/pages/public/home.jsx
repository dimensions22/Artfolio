import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUpRight, ArrowRight, Menu, X } from "lucide-react";
import { getProjects } from "../../utils/projectStorage";
import { getProfileSettings, getProfilePhotoBlob, PROFILE_UPDATED_EVENT } from "../../utils/profileStorage";
import { getPlaygroundContent, getPlaygroundImageUrl } from "../../utils/playgroundStorage";
import "./playground-public.css";

const PAGES_LAYOUT_KEY = "artfolio_pages_sections_layout";
const PREVIEW_DRAFT_KEY = "artfolio_pages_sections_preview_draft";
const DEFAULT_LAYOUT = {
  sections: ["hero", "featured", "about", "playground", "approach", "contact"].map((id) => ({ id, visible: true, name: ({ hero: "Hero", featured: "Featured Projects", about: "About", playground: "Art & Playground", approach: "Creative Approach", contact: "Contact" })[id] })),
  pages: [{ id: "home", name: "Home", visible: true }, { id: "work", name: "Work", visible: true }, { id: "about", name: "About", visible: true }, { id: "contact", name: "Contact", visible: true }],
};
function readPagesLayout() {
  try { const previewMode = new URLSearchParams(window.location.search).has("pages-preview"); const value = JSON.parse(localStorage.getItem(previewMode ? PREVIEW_DRAFT_KEY : PAGES_LAYOUT_KEY)); if (value && Array.isArray(value.sections) && Array.isArray(value.pages)) return value; } catch {}
  return DEFAULT_LAYOUT;
}

function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const [albumLaunch, setAlbumLaunch] = useState(null);
  const [albumReturn, setAlbumReturn] = useState(() => {
    try { const value = sessionStorage.getItem("artfolio_active_vinyl_album"); return value ? JSON.parse(value) : null; } catch { return null; }
  });
  const albumLaunchTimer = useRef(null);
  const albumReturnTimer = useRef(null);
  const [layout, setLayout] = useState(readPagesLayout);

  useEffect(() => {
    const refresh = () => setLayout(readPagesLayout());
    window.addEventListener("storage", refresh);
    window.addEventListener("artfolio:pages-sections-updated", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("artfolio:pages-sections-updated", refresh); };
  }, []);

  const sectionConfig = (id) => layout.sections.find((item) => item.id === id) || { visible: true };
  const sectionStyle = (id) => ({ display: (sectionConfig(id).visible === false || (id === "hero" && layout.pages.find((page) => page.id === "home")?.visible === false)) ? "none" : undefined, order: layout.sections.findIndex((item) => item.id === id) < 0 ? 0 : layout.sections.findIndex((item) => item.id === id) });

  const [activeSection, setActiveSection] = useState("home");
  const [profile, setProfile] = useState(getProfileSettings);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [playgroundContent, setPlaygroundContent] = useState(getPlaygroundContent);
  const [playgroundUrls, setPlaygroundUrls] = useState({});
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [albumCarouselIndex, setAlbumCarouselIndex] = useState(() => {
    const saved = Number(sessionStorage.getItem("artfolio_album_carousel_index"));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  });
  const [albumCarouselPaused, setAlbumCarouselPaused] = useState(false);
  const pointerStart = useRef(null);
  const albumPointerStart = useRef(null);
  const swipeMoved = useRef(false);
  const albumSwipeMoved = useRef(false);
  const suppressArtworkClick = useRef(false);
  const suppressAlbumClick = useRef(false);
  const swipeTouch = (event, startRef, setIndex, length, suppressRef) => {
    const x = event.changedTouches?.[0]?.clientX;
    if (x == null || startRef.current == null || Math.abs(x - startRef.current) < 35) return;
    suppressRef.current = true;
    setIndex((index) => (index + (x < startRef.current ? 1 : -1) + length) % length);
    window.setTimeout(() => { suppressRef.current = false; }, 450);
    startRef.current = null;
  };
  const dragCarousel = (event, startRef, setIndex, length, suppressRef) => {
    if (startRef.current == null || length < 2) return;
    const delta = event.clientX - startRef.current;
    if (Math.abs(delta) < 70) return;
    setIndex((index) => (index + (delta < 0 ? 1 : -1) + length) % length);
    suppressRef.current = true;
    startRef.current = null;
    window.setTimeout(() => { suppressRef.current = false; }, 450);
  };

  useEffect(() => {
    if (!albumReturn) return undefined;
    albumReturnTimer.current = window.setTimeout(() => {
      setAlbumReturn(null);
      sessionStorage.removeItem("artfolio_active_vinyl_album");
    }, 2500);
    return () => { if (albumReturnTimer.current) window.clearTimeout(albumReturnTimer.current); };
  }, [albumReturn]);

  useEffect(() => () => { if (albumLaunchTimer.current) window.clearTimeout(albumLaunchTimer.current); }, []);

  const openAlbumExperience = (album) => {
    if (albumLaunchTimer.current) window.clearTimeout(albumLaunchTimer.current);
    sessionStorage.setItem("artfolio_active_vinyl_album", JSON.stringify(album));
    sessionStorage.setItem("artfolio_album_carousel_index", String(albumCarouselIndex));
    setAlbumLaunch(album);
    albumLaunchTimer.current = window.setTimeout(() => {
      navigate(`/album/${album.id}`, { state: { vinylTransitionComplete: true } });
      setAlbumLaunch(null);
    }, 2850);
  };

  useEffect(() => {
    const refresh = () => setPlaygroundContent(getPlaygroundContent());
    window.addEventListener("artfolio:playground-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("artfolio:playground-updated", refresh); window.removeEventListener("storage", refresh); };
  }, []);

  const publishedArtworks = playgroundContent.artworks.filter((item) => item.published);
  const publishedAlbums = playgroundContent.albums.filter((item) => item.published);
  const carouselItems = publishedArtworks;
  const albumCarouselItems = publishedAlbums;

  useEffect(() => {
    let active = true; const urls = {};
    const imageItems = [
      ...publishedArtworks.map((item) => ({ id: item.id, assetId: item.imageId })),
      ...publishedAlbums.map((item) => ({ id: `album-${item.id}`, assetId: item.coverImageId })),
      ...publishedAlbums.flatMap((album) => (album.artworkIds || []).map((id) => { const artwork = publishedArtworks.find((item) => item.id === id); return artwork ? ({ id: artwork.id, assetId: artwork.imageId }) : null; }).filter(Boolean)),
    ];
    Promise.all(imageItems.map(async (item) => {
      if (!item.assetId) return;
      try { const url = await getPlaygroundImageUrl(item.assetId); if (url) urls[item.id] = url; } catch {}
    })).then(() => { if (active) setPlaygroundUrls(urls); else Object.values(urls).forEach((url) => URL.revokeObjectURL(url)); });
    return () => { active = false; };
  }, [playgroundContent]);

  useEffect(() => {
    if (carouselItems.length < 2 || carouselPaused) return;
    const timer = window.setInterval(() => setCarouselIndex((index) => (index + 1) % carouselItems.length), 3600);
    return () => window.clearInterval(timer);
  }, [carouselItems.length, carouselPaused]);

  useEffect(() => {
    if (albumCarouselItems.length < 2 || albumCarouselPaused) return;
    const timer = window.setInterval(() => setAlbumCarouselIndex((index) => (index + 1) % albumCarouselItems.length), 4200);
    return () => window.clearInterval(timer);
  }, [albumCarouselItems.length, albumCarouselPaused]);

  useEffect(() => {
    let active = true;
    let currentUrl = "";

    const refreshProfile = async () => {
      setProfile(getProfileSettings());
      try {
        const blob = await getProfilePhotoBlob();
        if (!active) return;
        if (currentUrl) URL.revokeObjectURL(currentUrl);
        currentUrl = blob ? URL.createObjectURL(blob) : "";
        setProfilePhotoUrl(currentUrl);
      } catch (error) {
        console.error("Could not load portfolio profile photo:", error);
      }
    };

    refreshProfile();
    window.addEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
    window.addEventListener("storage", refreshProfile);
    return () => {
      active = false;
      window.removeEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
      window.removeEventListener("storage", refreshProfile);
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, []);

useEffect(() => {
  const sections = ["home", "work", "about", "contact"];

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .sort(
          (a, b) => b.intersectionRatio - a.intersectionRatio
        );

      if (visibleSections.length > 0) {
        setActiveSection(visibleSections[0].target.id);
      }
    },
    {
      rootMargin: "-20% 0px -60% 0px",
      threshold: [0, 0.25, 0.5, 0.75],
    }
  );

  sections.forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });

  return () => observer.disconnect();
}, []);

  const projects = getProjects().filter(
    (project) => project.status === "Published"
  );

  const featuredProjects = [...projects].sort((a, b) => {
    const order = ["Phoenix Fitness", "Castrol", "Palestra"];
    const getOrder = (title) =>
      order.findIndex((name) =>
        title.toLowerCase().includes(name.toLowerCase())
      );

    return getOrder(a.title) - getOrder(b.title);
  });

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="public-home">
      {/* Navigation */}
      <header className="public-nav">
        <div className="public-nav-inner">
          <a href="#home" className="public-brand" onClick={closeMenu}>
            <span className="brand-mark">A</span>
            <span>Artfolio</span>
          </a>

          <nav className={`public-nav-links ${menuOpen ? "open" : ""}`}>
            {layout.pages.filter((page) => page.visible && ["home", "work", "about", "contact"].includes(page.id)).map((page) => { const target = page.id === "home" ? "home" : page.id; return <a key={page.id} href={`#${target}`} className={activeSection === target ? "active" : ""} onClick={closeMenu}>{page.name}</a>; })}
          </nav>

          {layout.pages.find((page) => page.id === "contact")?.visible !== false && <a href="#contact" className="public-nav-cta">
            Get In Touch <ArrowUpRight size={15} />
          </a>}

          <button
            className="public-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main className="public-home-sections" style={{ display: "flex", flexDirection: "column" }}>
        {/* Hero */}
        <section className="public-hero" id="home" style={sectionStyle("hero")}>
          <div className="public-container public-hero-grid">
            <div className="public-hero-content">
              <span className="public-eyebrow">
                {`${profile.fullName} — ${profile.professionalTitle}`.toUpperCase()}
              </span>

              <h1>
                DESIGNING WITH PURPOSE.
                <br />
                <span>CREATING WITH FEELING.</span>
              </h1>

              <p>
                {profile.bio}
              </p>

              <div className="public-hero-actions">
                <a href="#work" className="public-primary-button">
                  Explore My Work <ArrowUpRight size={17} />
                </a>

                <a href="#contact" className="public-secondary-button">
                  Get In Touch
                </a>
              </div>
            </div>

            <div className="public-hero-art" aria-label="Abstract wireframe sphere">
              <div className="hero-orbit orbit-one" />
              <div className="hero-orbit orbit-two" />
              <div className="hero-orbit orbit-three" />
              <div className="hero-sphere" />
              <span className="hero-art-label">FORM / FEELING / FUNCTION</span>
            </div>
          </div>

          <a href="#work" className="public-scroll-indicator">
            <ArrowDown size={16} /> SCROLL TO EXPLORE
          </a>
        </section>

        {/* Featured Work */}
        <section className="public-section public-work" id="work" style={sectionStyle("featured")}>
          <div className="public-container">
            <div className="public-section-heading">
              <div>
                <span className="public-eyebrow">SELECTED WORK</span>
                <h2>{sectionConfig("featured").name || "Featured Projects"}</h2>
              </div>

              <p>
                Brand identities, commemorative marks, and cohesive
                visual systems crafted with intention.
              </p>
            </div>

            <div className="public-project-grid">
              {featuredProjects.map((project, index) => (
                <Link
                  to={`/project/${project.id}`}
                  className={`public-project-card ${
                    index === 0 ? "featured" : ""
                  }`}
                  key={project.id}
                >
                  <div className="public-project-image">
                    {project.image && <img src={project.image} alt={project.title} />}
                    <span className="public-project-arrow">
                      <ArrowUpRight size={20} />
                    </span>
                  </div>

                  <div className="public-project-info">
                    <div>
                      <span className="public-project-category">
                        {project.category}
                      </span>
                      <h3>{project.title}</h3>
                      {index === 0 && project.description && (
                        <p>{project.description}</p>
                      )}
                    </div>

                    <ArrowUpRight size={19} />
                  </div>
                </Link>
              ))}

              {featuredProjects.length === 0 && (
                <p className="public-empty-projects">
                  Published projects will appear here.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* About */}
        <section className="public-section public-about" id="about" style={sectionStyle("about")}>
          <div className="public-container public-about-grid">
            <div className="public-about-visual">
              <div className="public-about-placeholder">
                {profilePhotoUrl ? (
                  <img src={profilePhotoUrl} alt={profile.fullName} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "inherit" }} />
                ) : (
                  <>
                    <span>{(profile.fullName || "S").split(/\s+/).map((part) => part[0]).slice(0, 3).join("").toUpperCase()}</span>
                    <small>{profile.professionalTitle.toUpperCase()}</small>
                  </>
                )}
              </div>
            </div>

            <div className="public-about-content">
              <span className="public-eyebrow">ABOUT SHIVAM</span>

              <h2>
                Visual storytelling shaped by curiosity, craft,
                and emotional clarity.
              </h2>

              <p>
                {profile.bio}
              </p>

              <p>
                Whether crafting a commemorative emblem, building a
                full identity system, or sketching late-night visual
                studies, I believe great design begins with honest
                observation and deliberate restraint.
              </p>

              <div className="public-disciplines">
                <div>
                  <strong>Brand Identity</strong>
                  <span>Logos, crests & systems</span>
                </div>
                <div>
                  <strong>Visual Art</strong>
                  <span>Illustration & print studies</span>
                </div>
                <div>
                  <strong>Art Direction</strong>
                  <span>Editorial & visual craft</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Art & Playground */}
        <section className="public-section public-playground" id="playground" style={sectionStyle("playground")}>
          <div className="public-container">
            <div className="public-section-heading public-playground-heading">
              <div>
                <span className="public-eyebrow">{(sectionConfig("playground").name || "Art & Playground").toUpperCase()}</span>
                <h2>Personal artwork, studies &amp; visual experiments.</h2>
              </div>

              <p>
                Self-initiated explorations in typography, form, and print
                outside client briefs.
              </p>
            </div>

            {carouselItems.length > 0 && <div className="public-playground-subsection">
              <div className="public-playground-subheading"><h3>Artwork</h3><span>Individual creations</span></div>
              <div className="public-playground-carousel" aria-label="Published artwork carousel" onContextMenu={(event) => event.preventDefault()} onClickCapture={(event) => { if (suppressArtworkClick.current) { event.preventDefault(); event.stopPropagation(); suppressArtworkClick.current = false; } }} onMouseEnter={() => setCarouselPaused(true)} onMouseLeave={() => setCarouselPaused(false)} onPointerDown={(event) => { if (event.button !== 0 && event.button !== 2) return; pointerStart.current = event.clientX; }} onPointerMove={(event) => dragCarousel(event, pointerStart, setCarouselIndex, carouselItems.length, suppressArtworkClick)} onPointerUp={(event) => { if (pointerStart.current !== null && Math.abs(event.clientX - pointerStart.current) > 35) setCarouselIndex((index) => (index + (event.clientX < pointerStart.current ? 1 : -1) + carouselItems.length) % carouselItems.length); pointerStart.current = null; }}>
                <div className="public-playground-track">
                  {carouselItems.map((item, index) => { let offset = index - carouselIndex; if (offset > carouselItems.length / 2) offset -= carouselItems.length; if (offset < -carouselItems.length / 2) offset += carouselItems.length; const imageUrl = playgroundUrls[item.id]; return <Link key={item.id} to={`/artwork/${item.id}`} draggable={false} className={`public-playground-carousel-card ${offset === 0 ? "is-active" : ""}`} style={{ "--card-offset": offset, "--card-distance": Math.abs(offset), zIndex: 30 - Math.abs(offset) }} aria-label={`Open ${item.title}`}><div className="public-playground-carousel-media">{imageUrl && <img draggable={false} src={imageUrl} alt={item.title}/>}<span className="public-playground-type">{item.category}</span></div><div className="public-playground-carousel-caption"><strong>{item.title}</strong><span>View artwork</span></div></Link>; })}
                </div>
                {carouselItems.length > 1 && <div className="public-playground-carousel-controls"><button type="button" onClick={() => setCarouselIndex((index) => (index - 1 + carouselItems.length) % carouselItems.length)} aria-label="Previous artwork">‹</button><span>{String(carouselIndex + 1).padStart(2, "0")} / {String(carouselItems.length).padStart(2, "0")}</span><button type="button" onClick={() => setCarouselIndex((index) => (index + 1) % carouselItems.length)} aria-label="Next artwork">›</button></div>}
              </div>
              <Link to="/playground" className="public-playground-explore">Explore All Artwork <ArrowUpRight size={16}/></Link>
            </div>}
            {albumCarouselItems.length > 0 && <div className="public-playground-subsection public-playground-albums-section">
              <div className="public-playground-subheading"><h3>Albums</h3><span>Curated collections</span></div>
              <div className="public-playground-carousel public-playground-album-carousel" aria-label="Published albums carousel" onContextMenu={(event) => event.preventDefault()} onClickCapture={(event) => { if (suppressAlbumClick.current) { event.preventDefault(); event.stopPropagation(); suppressAlbumClick.current = false; } }} onMouseEnter={() => setAlbumCarouselPaused(true)} onMouseLeave={() => setAlbumCarouselPaused(false)} onPointerDown={(event) => { if (event.button !== 0 && event.button !== 2) return; albumPointerStart.current = event.clientX; }} onPointerMove={(event) => dragCarousel(event, albumPointerStart, setAlbumCarouselIndex, albumCarouselItems.length, suppressAlbumClick)} onPointerUp={(event) => { if (albumPointerStart.current !== null && Math.abs(event.clientX - albumPointerStart.current) > 35) setAlbumCarouselIndex((index) => (index + (event.clientX < albumPointerStart.current ? 1 : -1) + albumCarouselItems.length) % albumCarouselItems.length); albumPointerStart.current = null; }}>
                <div className="public-playground-track">
                  {albumCarouselItems.map((item, index) => { let offset = index - albumCarouselIndex; if (offset > albumCarouselItems.length / 2) offset -= albumCarouselItems.length; if (offset < -albumCarouselItems.length / 2) offset += albumCarouselItems.length; const albumArtworks = (item.artworkIds || []).map((id) => publishedArtworks.find((art) => art.id === id)).filter(Boolean); const coverUrl = playgroundUrls[`album-${item.id}`]; return <button type="button" key={item.id} onClick={() => openAlbumExperience(item)} className={`public-playground-carousel-card public-playground-album-card ${offset === 0 ? "is-active" : ""}`} style={{ "--card-offset": offset, "--card-distance": Math.abs(offset), zIndex: 30 - Math.abs(offset) }} aria-label={`Open album ${item.title}`}><div className="public-playground-album-stack"><div className="public-playground-cd-stack">{albumArtworks.slice(0, 8).map((artwork, discIndex) => { const imageUrl = playgroundUrls[artwork.id]; return <span key={artwork.id} style={{ "--disc-index": discIndex, ...(imageUrl ? { backgroundImage: `url("${imageUrl}")` } : {}) }} />; })}</div><div className="public-playground-album-sleeve">{coverUrl && <img src={coverUrl} alt={item.title}/>}</div></div><div className="public-playground-carousel-caption"><strong>{item.title}</strong><span>{albumArtworks.length} artworks · Open collection</span></div></button>; })}
                </div>
                {albumCarouselItems.length > 1 && <div className="public-playground-carousel-controls"><button type="button" onClick={() => setAlbumCarouselIndex((index) => (index - 1 + albumCarouselItems.length) % albumCarouselItems.length)} aria-label="Previous album">‹</button><span>{String(albumCarouselIndex + 1).padStart(2, "0")} / {String(albumCarouselItems.length).padStart(2, "0")}</span><button type="button" onClick={() => setAlbumCarouselIndex((index) => (index + 1) % albumCarouselItems.length)} aria-label="Next album">›</button></div>}
              </div>
              <Link to="/playground" className="public-playground-explore">Explore All Albums <ArrowUpRight size={16}/></Link>
            </div>}
            {!carouselItems.length && !albumCarouselItems.length && <div className="public-playground-empty">New artwork and collections will appear here soon.</div>}
          </div>
        </section>

        {/* Creative Approach */}
        <section className="public-section public-approach" id="approach" style={sectionStyle("approach")}>
          <div className="public-container">
            <div className="public-section-heading">
              <div>
                <span className="public-eyebrow">{(sectionConfig("approach").name || "Creative Approach").toUpperCase()}</span>
                <h2>A disciplined rhythm from first sketch to final artifact.</h2>
              </div>
            </div>

            <div className="public-approach-grid">
              {[
                {
                  number: "01",
                  title: "Explore",
                  description:
                    "Immerse in the story, cultural context, and unspoken tension behind every brief before drawing a single line.",
                },
                {
                  number: "02",
                  title: "Experiment",
                  description:
                    "Push raw pencil sketches, typography, and tactile materials across unexpected directions to uncover original form.",
                },
                {
                  number: "03",
                  title: "Refine",
                  description:
                    "Strip away ornament until every curve, proportion, and colour relationship earns its place with clarity.",
                },
                {
                  number: "04",
                  title: "Create",
                  description:
                    "Deliver cohesive visual systems and expressive artwork built to resonate across print, space, and screen.",
                },
              ].map((stage) => (
                <article className="public-approach-card" key={stage.number}>
                  <span>{stage.number}</span>
                  <h3>{stage.title}</h3>
                  <p>{stage.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section className="public-section public-contact" id="contact" style={sectionStyle("contact")}>
          <div className="public-container">
            <div className="public-contact-card">
              <div>
                <span className="public-eyebrow">{(sectionConfig("contact").name || "Contact").toUpperCase()}</span>
                <h2>Have an idea? Let's create something meaningful.</h2>
                <p>
                  Open to brand identity commissions, visual direction,
                  and select creative collaborations.
                </p>
              </div>

              <div className="public-contact-action">
                <a href={`mailto:${profile.email}`}>
                  <span>
                    <small>EMAIL</small>
                    {profile.email}
                  </span>
                  <ArrowUpRight size={20} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="public-footer">
        <div className="public-container">
          <Link to="/" className="public-brand">
            <span className="brand-mark">A</span>
            <span>Artfolio</span>
          </Link>

          <span>© {new Date().getFullYear()} {profile.fullName}.</span>

          <a href="#home">Back to top ↑</a>
        </div>
      </footer>

      {albumReturn && <div className="artfolio-vinyl-launch is-returning" role="status" aria-live="polite">
        <div className="artfolio-vinyl-launch-copy"><span className="public-eyebrow">BACK IN THE COLLECTION</span><h2>{albumReturn.title}</h2><p>Returning the record to its sleeve...</p></div>
        <div className="artfolio-vinyl-player">
          <div className="artfolio-vinyl-player-platter"><div className="artfolio-vinyl-record" style={{ backgroundImage: `url(${playgroundUrls[(albumReturn.artworkIds || [])[0]] || playgroundUrls[`album-${albumReturn.id}`] || ""})` }}><span className="artfolio-vinyl-record-label"/></div></div>
          <div className="artfolio-vinyl-spindle"/><div className="artfolio-vinyl-tonearm"><span/></div><div className="artfolio-vinyl-player-controls"><i/><i/><i/></div>
          <div className="artfolio-return-sleeve" style={{ backgroundImage: `url(${playgroundUrls[`album-${albumReturn.id}`] || ""})` }} aria-hidden="true"/>
        </div>
      </div>}
      {albumLaunch && <div className="artfolio-vinyl-launch" role="status" aria-live="polite">
        <div className="artfolio-vinyl-launch-copy"><span className="public-eyebrow">NOW OPENING COLLECTION</span><h2>{albumLaunch.title}</h2><p>Preparing your record...</p></div>
        <div className="artfolio-vinyl-player">
          <div className="artfolio-vinyl-player-platter"><div className="artfolio-vinyl-record" style={{ backgroundImage: `url(${playgroundUrls[(albumLaunch.artworkIds || [])[0]] || playgroundUrls[`album-${albumLaunch.id}`] || ""})` }}><span className="artfolio-vinyl-record-label"/></div></div>
          <div className="artfolio-vinyl-spindle"/>
          <div className="artfolio-vinyl-tonearm"><span/></div>
          <div className="artfolio-vinyl-player-controls"><i/><i/><i/></div>
          <div className="artfolio-return-sleeve artfolio-entrance-sleeve" style={{ backgroundImage: `url(${playgroundUrls[`album-${albumLaunch.id}`] || ""})` }} aria-hidden="true"/>
        </div>
      </div>}
    </div>
  );
}

export default Home;
