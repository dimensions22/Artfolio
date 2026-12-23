import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { getProjectById } from "../../utils/projectStorage";
import { getPreviewSnapshot } from "../../utils/previewStorage";
import { getProfileSettings, PROFILE_UPDATED_EVENT } from "../../utils/profileStorage";
import { getJourneyImageUrl } from "../../utils/journeyImageStorage";

function ProjectCaseStudy() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get("preview");
  const returnTo = searchParams.get("returnTo");

  const [project, setProject] = useState(() =>
    previewToken ? null : getProjectById(id)
  );
  const [loading, setLoading] = useState(Boolean(previewToken));
  const [profile, setProfile] = useState(getProfileSettings);
  const [journeyImageUrls, setJourneyImageUrls] = useState({});

  useEffect(() => {
    const refreshProfile = () => setProfile(getProfileSettings());
    window.addEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
    window.addEventListener("storage", refreshProfile);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, refreshProfile);
      window.removeEventListener("storage", refreshProfile);
    };
  }, []);

  useEffect(() => {
    if (!previewToken) {
      setProject(getProjectById(id));
      setLoading(false);
      return;
    }

    let active = true;
    getPreviewSnapshot(previewToken)
      .then((snapshot) => {
        if (active) {
          setProject(snapshot);
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error("Could not load project preview:", error);
        if (active) {
          setProject(null);
          setLoading(false);
        }
      });

    return () => { active = false; };
  }, [previewToken, id]);

  useEffect(() => {
    if (!project) { setJourneyImageUrls({}); return undefined; }
    let active = true;
    const createdUrls = [];
    Promise.all((project.journey || []).map(async (stage) => {
      const url = await getJourneyImageUrl(stage.image);
      if (url && url.startsWith("blob:")) createdUrls.push(url);
      return [stage.id, url];
    })).then((entries) => {
      if (active) setJourneyImageUrls(Object.fromEntries(entries));
      else createdUrls.forEach((url) => URL.revokeObjectURL(url));
    }).catch((error) => console.error("Could not load Creative Journey images:", error));
    return () => {
      active = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [project]);

  if (loading) {
    return (
      <div className="case-study-not-found">
        <h1>Preparing Preview...</h1>
        <p>Please wait while your project loads.</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="case-study-not-found">
        <h1>Project not found</h1>
        <Link to={returnTo || "/"}>Go Back</Link>
      </div>
    );
  }

  const journey = (project.journey || []).filter((stage) => {
    const hasText = Boolean(stage.title?.trim() || stage.description?.trim());
    const resolvedImage = journeyImageUrls[stage.id] || (stage.image?.startsWith("data:") ? stage.image : "");
    return hasText || Boolean(resolvedImage);
  });
  const backLink = previewToken && returnTo ? returnTo : "/";

  return (
    <div className="case-study-page">
      <nav className="case-study-nav">
        <Link to={backLink} className="case-study-back">
          <ArrowLeft size={17} />
          {previewToken ? "Back to Editor" : "Back to Portfolio"}
        </Link>

        <span>ARTFOLIO.</span>

        {previewToken && <span className="case-study-preview-badge">PREVIEW</span>}
      </nav>

      <main>
        <section className="case-study-hero">
          <div className="case-study-heading">
            <span className="case-study-category">{project.category}</span>
            <h1>{project.title}</h1>
            {project.tagline && <h2>{project.tagline}</h2>}
            {project.description && <p>{project.description}</p>}
            <div className="case-study-year">PROJECT / {project.year}</div>
          </div>

          {project.image && (
            <div className="case-study-cover" style={{ "--cover-background": `url("${project.image}")` }}>
              <img src={project.image} alt={project.title} />
            </div>
          )}
        </section>

        {journey.length > 0 && (
          <section className="case-study-journey">
            <div className="journey-intro">
              <span>BEHIND THE DESIGN</span>
              <h2>The Creative Journey.</h2>
              <p>Every design begins with an idea. Here's how this project came together.</p>
            </div>

            <div className="public-journey-stages">
              {journey.map((stage, index) => (
                <article className="public-journey-stage" key={stage.id || index}>
                  <div className="public-stage-number">0{index + 1}</div>
                  <div className="public-stage-content">
                    <div className="public-stage-text">
                      {stage.title?.trim() && <h3>{stage.title}</h3>}
                      {stage.description?.trim() && <p>{stage.description}</p>}
                    </div>
                    {(journeyImageUrls[stage.id] || (stage.image?.startsWith("data:") ? stage.image : "")) && (
                      <div className="public-stage-image">
                        <img src={journeyImageUrls[stage.id] || stage.image} alt={stage.title || `Creative process ${index + 1}`} />
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="case-study-footer">
        <span>ARTFOLIO. / {profile.fullName}</span>
        <Link to="/">
          Explore Portfolio <ArrowUpRight size={16} />
        </Link>
      </footer>
    </div>
  );
}

export default ProjectCaseStudy;
