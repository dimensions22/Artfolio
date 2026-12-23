import { projects as defaultProjects } from "../data/projects";
import { notifyCloudContentChanged } from "./cloudStorage";

const STORAGE_KEY = "artfolio_projects";

export function getProjects() {
  const savedProjects = localStorage.getItem(STORAGE_KEY);

  if (savedProjects) {
    try {
      return JSON.parse(savedProjects);
    } catch {
      return defaultProjects;
    }
  }

  return defaultProjects;
}

export function saveProjects(projects) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  window.dispatchEvent(new Event("artfolio:projects-updated"));
  notifyCloudContentChanged();
}

export function getProjectById(id) {
  return getProjects().find(
    (project) => project.id === Number(id)
  );
}

export function addProject(project) {
  const currentProjects = getProjects();
  const nextId = currentProjects.reduce(
    (highestId, currentProject) => Math.max(highestId, Number(currentProject.id) || 0),
    0
  ) + 1;

  const newProject = {
    ...project,
    id: nextId,
    journey: project.journey || [],
  };

  saveProjects([...currentProjects, newProject]);
  return newProject;
}

export function updateProject(updatedProject) {
  const currentProjects = getProjects();

  const updatedProjects = currentProjects.map((project) =>
    project.id === updatedProject.id ? updatedProject : project
  );

  saveProjects(updatedProjects);
  return updatedProjects;
}


export function deleteProject(projectId) {
  const updatedProjects = getProjects().filter(
    (project) => project.id !== projectId
  );

  saveProjects(updatedProjects);
  return updatedProjects;
}
