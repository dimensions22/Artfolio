import {
  Plus,
  Pencil,
  FolderKanban,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useState } from "react";
import { getProjects, deleteProject } from "../../utils/projectStorage";

function Projects() {
  const [projects, setProjects] = useState(() => getProjects());
  const [projectToDelete, setProjectToDelete] = useState(null);

  const handleDelete = () => {
    if (!projectToDelete) return;

    const updatedProjects = deleteProject(projectToDelete.id);
    setProjects(updatedProjects);
    setProjectToDelete(null);
  };

  const published = projects.filter(
    (project) => project.status === "Published"
  ).length;

  return (
    <div className="projects-page">
      <div className="projects-page-heading">
        <div>
          <span className="eyebrow">PORTFOLIO MANAGEMENT</span>
          <h1>My Projects</h1>
          <p>Manage, organise and showcase your creative work.</p>
        </div>

        <Link to="/admin/projects/new" className="primary-button">
          <Plus size={17} />
          Add New Project
        </Link>
      </div>

      <div className="projects-overview">
        <div className="overview-item">
          <FolderKanban size={19} />
          <div>
            <span>Total projects</span>
            <strong>{String(projects.length).padStart(2, "0")}</strong>
          </div>
        </div>

        <div className="overview-item">
          <div className="overview-status published-dot"></div>
          <div>
            <span>Published</span>
            <strong>{String(published).padStart(2, "0")}</strong>
          </div>
        </div>

        <div className="overview-item">
          <div className="overview-status draft-dot"></div>
          <div>
            <span>Drafts</span>
            <strong>{String(projects.length - published).padStart(2, "0")}</strong>
          </div>
        </div>
      </div>

      <div className="projects-list-heading">
        <h2>All Projects</h2>
        <span>{projects.length} projects</span>
      </div>

      <div className="projects-management-grid">
        {projects.map((project) => (
          <article className="management-project-card" key={project.id}>
            <div className="management-project-image">
              {project.image ? (
                <img src={project.image} alt={project.title} />
              ) : (
                <div className="management-project-image-placeholder">No cover image</div>
              )}
            </div>

            <div className="management-project-content">
              <div className="management-project-top">
                <span className="project-category">{project.category || "Uncategorised"}</span>
                <span className={`project-status ${project.status === "Published" ? "published" : "draft"}`}>
                  <span></span>
                  {project.status}
                </span>
              </div>

              <h3>{project.title}</h3>

              <div className="management-project-footer">
                <span>{project.year}</span>
                <div className="management-project-actions">
                  <Link
                    to={`/admin/projects/${project.id}/edit`}
                    className="icon-button"
                    aria-label={`Edit ${project.title}`}
                  >
                    <Pencil size={15} />
                  </Link>
                  <button
                    type="button"
                    className="icon-button danger-button"
                    aria-label={`Delete ${project.title}`}
                    title={`Delete ${project.title}`}
                    onClick={() => setProjectToDelete(project)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {projectToDelete && (
        <div
          className="delete-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setProjectToDelete(null);
          }}
        >
          <section
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            aria-describedby="delete-modal-description"
          >
            <button
              type="button"
              className="delete-modal-close"
              aria-label="Close confirmation"
              onClick={() => setProjectToDelete(null)}
            >
              <X size={18} />
            </button>

            <div className="delete-modal-icon">
              <AlertTriangle size={23} />
            </div>

            <span className="delete-modal-eyebrow">DELETE PROJECT</span>
            <h2 id="delete-modal-title">Are you sure?</h2>
            <p id="delete-modal-description">
              You are about to delete <strong>{projectToDelete.title}</strong>.
              This will permanently remove it from your portfolio. This action
              cannot be undone.
            </p>

            <div className="delete-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setProjectToDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="delete-modal-confirm"
                onClick={handleDelete}
              >
                <Trash2 size={16} />
                Delete project
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Projects;
