import { useState, useRef, useEffect } from "react";

import {
  ArrowLeft,
  Save,
  Image,
  Plus,
  Eye,
  CheckCircle2,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

import { Link, useParams, Navigate, useNavigate } from "react-router-dom";
import { FolderOpen, X, Search } from "lucide-react";
import { getMediaItems, createMediaUrl } from "../../utils/mediaStorage";
import { savePreviewSnapshot, getPreviewSnapshot } from "../../utils/previewStorage";
import { getJourneyImageUrl, persistJourneyImageReference, saveJourneyImage } from "../../utils/journeyImageStorage";

import {
  getProjectById,
  addProject,
  updateProject,
} from "../../utils/projectStorage";

function ProjectEditor({ isNewProject = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const selectedProject = isNewProject ? null : getProjectById(id);

  const [project, setProject] = useState(() => selectedProject || ({
    id: null,
    title: "",
    category: "",
    image: "",
    status: "Draft",
    year: String(new Date().getFullYear()),
    tagline: "",
    description: "",
    journey: [],
  }));
  const [saved, setSaved] = useState(false);
  const [journeyImageUrls, setJourneyImageUrls] = useState({});

  useEffect(() => {
    let active = true;
    const createdUrls = [];
    Promise.all((project.journey || []).map(async (stage) => {
      if (!stage.image) return [stage.id, ""];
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
  }, [project.journey]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const restoreToken = params.get("restorePreview");
    if (!restoreToken) return;

    let active = true;
    getPreviewSnapshot(restoreToken)
      .then((snapshot) => {
        if (!active || !snapshot) return;
        setProject(snapshot);
        setSaved(false);
        params.delete("restorePreview");
        const query = params.toString();
        const cleanUrl = query
          ? `${window.location.pathname}?${query}`
          : window.location.pathname;
        window.history.replaceState({}, "", cleanUrl);
      })
      .catch((error) => {
        console.error("Could not restore project draft:", error);
        alert("The project draft could not be restored. Your last saved version is still available.");
      });

    return () => {
      active = false;
    };
  }, []);

  const fileInputRef = useRef(null);
  const [mediaPicker, setMediaPicker] = useState({
    open: false,
    target: null,
    items: [],
    query: "",
    loading: false,
    error: "",
  });

  if (!isNewProject && !selectedProject) {
    return <Navigate to="/admin/projects" replace />;
  }

  const updateField = (field, value) => {
    setProject((current) => ({
      ...current,
      [field]: value,
    }));

    setSaved(false);
  };

  // COVER IMAGE UPLOAD

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      updateField("image", reader.result);
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  // MEDIA GALLERY PICKER

  const openMediaPicker = async (target) => {
    setMediaPicker({
      open: true,
      target,
      items: [],
      query: "",
      loading: true,
      error: "",
    });

    try {
      const storedItems = await getMediaItems();
      const itemsWithUrls = storedItems.map((item) => ({
        ...item,
        url: createMediaUrl(item.blob),
      }));

      setMediaPicker((current) => ({
        ...current,
        items: itemsWithUrls,
        loading: false,
      }));
    } catch (error) {
      setMediaPicker((current) => ({
        ...current,
        loading: false,
        error: error.message || "Could not load the Media Gallery.",
      }));
    }
  };

  const closeMediaPicker = () => {
    mediaPicker.items.forEach((item) => {
      if (item.url) URL.revokeObjectURL(item.url);
    });
    setMediaPicker({
      open: false,
      target: null,
      items: [],
      query: "",
      loading: false,
      error: "",
    });
  };

  const selectMediaItem = (item) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (mediaPicker.target?.type === "cover") {
        updateField("image", reader.result);
      } else if (mediaPicker.target?.type === "stage") {
        persistJourneyImageReference(reader.result)
          .then((reference) => updateStage(mediaPicker.target.stageId, "image", reference))
          .catch((error) => alert(error.message || "Could not save this journey image."));
      }

      closeMediaPicker();
    };

    reader.onerror = () => {
      setMediaPicker((current) => ({
        ...current,
        error: "Could not read this image. Please try again.",
      }));
    };

    reader.readAsDataURL(item.blob);
  };

  const matchingMediaItems = mediaPicker.items.filter((item) =>
    item.name.toLowerCase().includes(mediaPicker.query.toLowerCase())
  );

  // ADD JOURNEY STAGE

  const addStage = () => {
    const newStage = {
      id: Date.now(),
      title: "",
      description: "",
      image: "",
    };

    updateField("journey", [
      ...(project.journey || []),
      newStage,
    ]);
  };

  // UPDATE JOURNEY STAGE

  const updateStage = (stageId, field, value) => {
    const updatedJourney = (project.journey || []).map((stage) =>
      stage.id === stageId
        ? { ...stage, [field]: value }
        : stage
    );

    updateField("journey", updatedJourney);
  };

  // DELETE JOURNEY STAGE

  const deleteStage = (stageId) => {
    const updatedJourney = (project.journey || []).filter(
      (stage) => stage.id !== stageId
    );

    updateField("journey", updatedJourney);
  };

  // REORDER JOURNEY STAGES

  const moveStage = (index, direction) => {
    const updatedJourney = [...(project.journey || [])];
    const newIndex = index + direction;

    if (newIndex < 0 || newIndex >= updatedJourney.length) return;

    [updatedJourney[index], updatedJourney[newIndex]] = [
      updatedJourney[newIndex],
      updatedJourney[index],
    ];

    updateField("journey", updatedJourney);
  };

  // JOURNEY IMAGE UPLOAD

  const handleStageImageUpload = (stageId, event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      event.target.value = "";
      return;
    }

    saveJourneyImage(file)
      .then((reference) => updateStage(stageId, "image", reference))
      .catch((error) => alert(error.message || "Could not save this journey image."))
      .finally(() => { event.target.value = ""; });
  };

  // SAVE PROJECT

  const handleSave = async () => {
    if (!project.title.trim()) {
      alert("Please enter a project title before saving.");
      return;
    }

    try {
      const projectToSave = {
        ...project,
        journey: await Promise.all((project.journey || []).map(async (stage) => ({
          ...stage,
          image: await persistJourneyImageReference(stage.image),
        }))),
      };

    if (isNewProject) {
      const createdProject = addProject(projectToSave);
      setProject(createdProject);
      setSaved(true);
      navigate(`/admin/projects/${createdProject.id}/edit`, { replace: true });
      return;
    }

    updateProject(projectToSave);
    setProject(projectToSave);
    setSaved(true);
    } catch (error) {
      alert(error?.message || "Could not save the project. Please try again.");
    }
  };

  return (
    <div className="project-editor-page">

      {/* HEADER */}

      <div className="editor-header">
        <div>
          <Link to="/admin/projects" className="editor-back-link">
            <ArrowLeft size={16} />
            Back to Projects
          </Link>

          <h1>{isNewProject ? "Create New Project" : "Project Editor"}</h1>
          <p>Manage your project information and presentation.</p>
        </div>

        <div className="editor-header-actions">

          <button
            className="secondary-button"
            type="button"
            onClick={async () => {
              const previewToken = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
              try {
                await savePreviewSnapshot(previewToken, project);

                const returnTo = project.id
                  ? `/admin/projects/${project.id}/edit?restorePreview=${encodeURIComponent(previewToken)}`
                  : `/admin/projects?restorePreview=${encodeURIComponent(previewToken)}`;

                const previewUrl =
                  `/project/preview?preview=${encodeURIComponent(previewToken)}` +
                  `&returnTo=${encodeURIComponent(returnTo)}`;

                navigate(previewUrl);
              } catch (error) {
                alert(error?.message || "Could not prepare the project preview. Please try again.");
              }
            }}
          >
            <Eye size={16} />
            Preview
          </button>

          <button className="primary-button" onClick={handleSave}>
            {saved ? <CheckCircle2 size={16} /> : <Save size={16} />}
            {saved ? "Saved" : "Save Changes"}
          </button>

        </div>
      </div>

      {/* EDITOR LAYOUT */}

      <div className="editor-layout">

        <div className="editor-main">

          {/* PROJECT INFORMATION */}

          <section className="editor-card">

            <div className="editor-section-heading">
              <div>
                <h2>Project Information</h2>
                <p>Basic information about your creative work.</p>
              </div>
            </div>

            <div className="editor-form">

              <label>
                Project Title
                <input
                  type="text"
                  value={project.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                />
              </label>

              <label>
                Category
                <input
                  type="text"
                  value={project.category}
                  onChange={(event) =>
                    updateField("category", event.target.value)
                  }
                />
              </label>

              <label>
                Tagline
                <input
                  type="text"
                  value={project.tagline}
                  onChange={(event) =>
                    updateField("tagline", event.target.value)
                  }
                />
              </label>

              <label>
                Project Description
                <textarea
                  rows="6"
                  value={project.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Describe the project, its purpose and creative direction..."
                />
              </label>

            </div>

          </section>

          {/* COVER IMAGE */}

          <section className="editor-card">

            <div className="editor-section-heading">
              <div>
                <h2>Cover Image</h2>
                <p>Main visual displayed for this project.</p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleImageUpload}
            />

            <div className="editor-upload-area">

              {project.image ? (
                <img
                  src={project.image}
                  alt="Project cover preview"
                  className="editor-cover-preview"
                />
              ) : (
                <Image size={30} />
              )}

              <h3>
                {project.image
                  ? "Current project cover"
                  : "Upload project cover"}
              </h3>

              <p>Choose an image file.</p>

              <button
                className="secondary-button"
                type="button"
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus size={15} />
                {project.image ? "Change Image" : "Select Image"}
              </button>

              <button
                className="secondary-button media-library-select-button"
                type="button"
                onClick={() => openMediaPicker({ type: "cover" })}
              >
                <FolderOpen size={15} />
                Choose from Media Gallery
              </button>

            </div>

          </section>

          {/* CREATIVE JOURNEY */}

          <section className="editor-card">

            <div className="editor-section-heading">
              <div>
                <h2>Creative Journey</h2>
                <p>Show the process behind your final design.</p>
              </div>

              <button
                className="secondary-button"
                type="button"
                onClick={addStage}
              >
                <Plus size={15} />
                Add Stage
              </button>
            </div>

            <div className="journey-stages">

              {(project.journey || []).length === 0 ? (

                <div className="journey-empty-state">
                  <Image size={25} />
                  <strong>No creative stages added yet</strong>
                  <span>
                    Add sketches, explorations and development stages.
                  </span>
                </div>

              ) : (

                (project.journey || []).map((stage, index) => (

                  <div className="journey-stage-card" key={stage.id}>

                    <div className="journey-stage-heading">

                      <h3>Stage {index + 1}</h3>

                      <div className="journey-stage-actions">

                        <button
                          type="button"
                          className="icon-button"
                          disabled={index === 0}
                          onClick={() => moveStage(index, -1)}
                          aria-label="Move stage up"
                        >
                          <ArrowUp size={15} />
                        </button>

                        <button
                          type="button"
                          className="icon-button"
                          disabled={index === project.journey.length - 1}
                          onClick={() => moveStage(index, 1)}
                          aria-label="Move stage down"
                        >
                          <ArrowDown size={15} />
                        </button>

                        <button
                          type="button"
                          className="icon-button danger-button"
                          onClick={() => deleteStage(stage.id)}
                          aria-label="Delete stage"
                        >
                          <Trash2 size={15} />
                        </button>

                      </div>

                    </div>

                    <div className="editor-form">

                      <label>
                        Stage Title
                        <input
                          type="text"
                          value={stage.title}
                          placeholder="e.g. Initial Sketches"
                          onChange={(event) =>
                            updateStage(stage.id, "title", event.target.value)
                          }
                        />
                      </label>

                      <label>
                        Stage Description
                        <textarea
                          rows="3"
                          value={stage.description}
                          placeholder="Describe this stage..."
                          onChange={(event) =>
                            updateStage(
                              stage.id,
                              "description",
                              event.target.value
                            )
                          }
                        />
                      </label>

                    </div>

                    <div className="journey-image-upload">

                      {stage.image && (
                        <img
                          src={journeyImageUrls[stage.id] || (stage.image?.startsWith("data:") ? stage.image : "")}
                          alt={stage.title || "Journey stage"}
                        />
                      )}

                      <label className="secondary-button journey-upload-button">

                        <Plus size={15} />

                        {stage.image ? "Change Image" : "Upload Stage Image"}

                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(event) =>
                            handleStageImageUpload(stage.id, event)
                          }
                        />

                      </label>

                      <button
                        type="button"
                        className="secondary-button media-library-select-button"
                        onClick={() =>
                          openMediaPicker({ type: "stage", stageId: stage.id })
                        }
                      >
                        <FolderOpen size={15} />
                        Choose from Media Gallery
                      </button>

                      <span>Select an image file</span>

                    </div>

                  </div>

                ))

              )}

            </div>

          </section>

        </div>

        {/* EDITOR SIDEBAR */}

        <aside className="editor-sidebar">

          <section className="editor-card">

            <h2>Publishing</h2>

            <label className="editor-label">
              Project Status

              <select
                value={project.status}
                onChange={(event) =>
                  updateField("status", event.target.value)
                }
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </select>
            </label>

            <label className="editor-label">
              Project Year

              <input
                type="text"
                value={project.year}
                onChange={(event) =>
                  updateField("year", event.target.value)
                }
              />
            </label>

          </section>

          <section className="editor-card">

            <h2>Project Details</h2>

            <div className="editor-detail-row">
              <span>Project ID</span>
              <strong>{project.id ? String(project.id).padStart(2, "0") : "Assigned on save"}</strong>
            </div>

            <div className="editor-detail-row">
              <span>Content type</span>
              <strong>Case Study</strong>
            </div>

          </section>

        </aside>

      </div>

      {mediaPicker.open && (
        <div
          className="media-modal-backdrop editor-media-picker-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeMediaPicker();
          }}
        >
          <section
            className="editor-media-picker"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-media-picker-title"
          >
            <div className="editor-media-picker-heading">
              <div>
                <span className="eyebrow">YOUR ASSET LIBRARY</span>
                <h2 id="editor-media-picker-title">Choose an image</h2>
                <p>Select an image from your Media Gallery.</p>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={closeMediaPicker}
                aria-label="Close media picker"
              >
                <X size={17} />
              </button>
            </div>

            <div className="media-search editor-media-picker-search">
              <Search size={17} />
              <input
                type="search"
                value={mediaPicker.query}
                onChange={(event) =>
                  setMediaPicker((current) => ({
                    ...current,
                    query: event.target.value,
                  }))
                }
                placeholder="Search images by filename..."
                aria-label="Search gallery images"
              />
            </div>

            {mediaPicker.error && (
              <div className="media-error" role="alert">
                {mediaPicker.error}
              </div>
            )}

            {mediaPicker.loading ? (
              <div className="media-empty">
                <Image size={28} />
                <strong>Loading your images...</strong>
              </div>
            ) : matchingMediaItems.length === 0 ? (
              <div className="media-empty editor-media-picker-empty">
                <Image size={28} />
                <strong>
                  {mediaPicker.items.length
                    ? "No matching images"
                    : "Your Media Gallery is empty"}
                </strong>
                <span>
                  {mediaPicker.items.length
                    ? "Try another filename."
                    : "Upload images in Media Gallery first, then select them here."}
                </span>
                <Link
                  className="secondary-button"
                  to="/admin/media"
                  onClick={closeMediaPicker}
                >
                  Open Media Gallery
                </Link>
              </div>
            ) : (
              <div className="editor-media-picker-grid">
                {matchingMediaItems.map((item) => (
                  <button
                    type="button"
                    className="editor-media-picker-item"
                    key={item.id}
                    onClick={() => selectMediaItem(item)}
                    title={`Select ${item.name}`}
                  >
                    <span className="editor-media-picker-thumb">
                      <img src={item.url} alt="" />
                    </span>
                    <strong>{item.name}</strong>
                    <span>{item.width && item.height
                      ? `${item.width} × ${item.height}`
                      : "Image"}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="media-modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={closeMediaPicker}
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}

    </div>
  );
}

export default ProjectEditor;