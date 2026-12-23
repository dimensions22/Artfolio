import {
  Folder,
  Check,
  Clock3,
  Plus,
  ArrowUpRight,
  Pencil,
  Globe,
  Palette,
  Eye,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getProjects } from "../../utils/projectStorage";
import { getPlaygroundContent, getPlaygroundImageUrl } from "../../utils/playgroundStorage";

const activities = [
  {
    title: "Edited Castrol",
    description: "10-Year Anniversary",
    time: "Today",
    icon: Pencil,
  },
  {
    title: "Edited Palestra Fitness Club",
    description: "Brand Identity",
    time: "Yesterday",
    icon: Pencil,
  },
  {
    title: "Portfolio updated",
    description: "Public portfolio update",
    time: "2 days ago",
    icon: Globe,
  },
];

function Dashboard() {
  const projects = getProjects();
  const [playground, setPlayground] = useState(getPlaygroundContent);

  useEffect(() => {
    const refreshPlayground = () => setPlayground(getPlaygroundContent());
    window.addEventListener("artfolio:playground-updated", refreshPlayground);
    window.addEventListener("storage", refreshPlayground);
    return () => {
      window.removeEventListener("artfolio:playground-updated", refreshPlayground);
      window.removeEventListener("storage", refreshPlayground);
    };
  }, []);

  const publishedCount = projects.filter(
    (project) => project.status === "Published"
  ).length;

  return (
    <div className="dashboard-page">

      {/* Welcome section */}

      <section className="welcome-banner">
        <div className="welcome-copy">
          <span className="eyebrow">PORTFOLIO STUDIO</span>

          <h1>Your creative space.</h1>

          <p>
            Manage your projects and shape how your work appears online.
          </p>
        </div>

        <Link to="/admin/projects" className="primary-button">
          <Plus size={18} />
          Add New Project
        </Link>

        <div className="welcome-decoration">
          <div className="sphere-ring ring-one"></div>
          <div className="sphere-ring ring-two"></div>
          <div className="sphere-center"></div>
        </div>
      </section>

      {/* Statistics */}

      <section className="stats-grid">

        <div className="stat-card">
          <div className="stat-icon">
            <Folder size={19} />
          </div>

          <div>
            <span>Total projects</span>
            <h2>{String(projects.length).padStart(2, "0")}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Check size={19} />
          </div>

          <div>
            <span>Published projects</span>
            <h2>{String(publishedCount).padStart(2, "0")}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Clock3 size={19} />
          </div>

          <div>
            <span>Last updated</span>
            <h2 className="stat-text">Today</h2>
          </div>
        </div>

      </section>

      {/* Projects */}

      <section className="projects-section">

        <div className="section-heading">
          <div>
            <h2>My Projects</h2>
            <p>Edit and organise the work in your portfolio.</p>
          </div>

          <Link to="/admin/projects" className="text-button">
            View all projects
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="dashboard-project-grid">

          {projects.map((project) => (
            <article className="dashboard-project-card" key={project.id}>

              <div className="dashboard-project-image">
                <img
                  src={project.image}
                  alt={project.title}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />

                <Link
                  to={`/project/${project.id}?returnTo=%2Fadmin`}
                  className="project-image-overlay"
                  aria-label={`Preview ${project.title}`}
                  title={`Preview ${project.title}`}
                >
                  <Eye size={17} />
                </Link>
              </div>

              <div className="dashboard-project-info">

                <span className="project-category">
                  {project.category}
                </span>

                <h3>{project.title}</h3>

                <div className="project-card-footer">

                  <span
                    className={`project-status ${
                      project.status === "Published"
                        ? "published"
                        : "draft"
                    }`}
                  >
                    <span></span>
                    {project.status}
                  </span>

                  <Link
                    to={`/admin/projects/${project.id}/edit`}
                    className="icon-button"
                    aria-label={`Edit ${project.title}`}
                  >
                    <Pencil size={15} />
                  </Link>

                </div>

              </div>

            </article>
          ))}

        </div>

      </section>

      {/* Playground overview */}

      <section className="projects-section dashboard-playground-overview">
        <div className="section-heading">
          <div>
            <h2>Playground</h2>
            <p>Your personal artwork, studies and visual experiments.</p>
          </div>
          <Link to="/admin/playground" className="text-button">
            Manage Playground
            <ArrowUpRight size={17} />
          </Link>
        </div>

        {playground.artworks.length || playground.albums.length ? (
          <div className="dashboard-playground-grid">
            {playground.artworks.slice(0, 4).map((artwork) => (
              <DashboardPlaygroundCard key={artwork.id} item={artwork} type="artwork" />
            ))}
            {playground.albums.slice(0, Math.max(0, 4 - Math.min(playground.artworks.length, 4))).map((album) => (
              <DashboardPlaygroundCard key={album.id} item={album} type="album" />
            ))}
          </div>
        ) : (
          <div className="dashboard-playground-empty">
            <span>No artwork or albums added yet.</span>
            <Link to="/admin/playground" className="text-button">Add your first artwork <ArrowUpRight size={16} /></Link>
          </div>
        )}
      </section>

      {/* Activity and quick actions */}

      <section className="dashboard-bottom-grid">

        <div className="dashboard-panel">

          <div className="panel-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Project edits and portfolio updates.</p>
            </div>

            <span className="sample-badge">Sample data</span>
          </div>

          <div className="activity-list">

            {activities.map((activity) => {
              const Icon = activity.icon;

              return (
                <div className="activity-item" key={activity.title}>

                  <div className="activity-icon">
                    <Icon size={16} />
                  </div>

                  <div className="activity-description">
                    <strong>{activity.title}</strong>
                    <span>{activity.description}</span>
                  </div>

                  <span className="activity-time">
                    {activity.time}
                  </span>

                </div>
              );
            })}

          </div>

        </div>

        <div className="dashboard-panel">

          <div className="panel-heading">
            <div>
              <h2>Quick actions</h2>
              <p>Shortcuts to common portfolio tasks.</p>
            </div>
          </div>

          <div className="quick-actions">

            <Link to="/admin/projects" className="quick-action">
              <Plus size={17} />
              Add New Project
              <ArrowUpRight size={15} />
            </Link>

            <Link to="/admin/pages" className="quick-action">
              <Globe size={17} />
              Edit Homepage
              <ArrowUpRight size={15} />
            </Link>

            <Link to="/admin/appearance" className="quick-action">
              <Palette size={17} />
              Customise Appearance
              <ArrowUpRight size={15} />
            </Link>

            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="quick-action"
            >
              <Eye size={17} />
              Preview Portfolio
              <ArrowUpRight size={15} />
            </a>

          </div>

        </div>

      </section>

    </div>
  );
}

function DashboardPlaygroundCard({ item, type }) {
  const [imageUrl, setImageUrl] = useState("");
  const imageId = type === "album" ? item.coverImageId : item.imageId;

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    if (imageId) {
      getPlaygroundImageUrl(imageId).then((url) => {
        if (active) {
          objectUrl = url;
          setImageUrl(url);
        } else if (url) {
          URL.revokeObjectURL(url);
        }
      }).catch(() => {
        if (active) setImageUrl("");
      });
    } else {
      setImageUrl("");
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId]);

  return (
    <Link to="/admin/playground" className="dashboard-playground-card">
      <div className="dashboard-playground-thumb">
        {imageUrl ? <img src={imageUrl} alt={item.title} /> : <span>No image</span>}
      </div>
      <div className="dashboard-playground-card-info">
        <span>{type === "album" ? "ALBUM" : item.category || "ARTWORK"}</span>
        <strong>{item.title}</strong>
      </div>
    </Link>
  );
}

export default Dashboard;