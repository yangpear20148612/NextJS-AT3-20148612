"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "../../lib/api";
import CreateProject from "./createProject";
import UpdateProject from "./updateProject";
import DeleteProject from "./deleteProject";

// Normalize list responses (supports a direct array or { data: [...] })
function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

// Trim a description down to at most 6 words for compact list display
function shortenToSixWords(text) {
  if (!text) return "";
  const words = text.trim().split(/\s+/);
  if (words.length <= 6) return text.trim();
  return `${words.slice(0, 6).join(" ")}…`;
}

export default function ProjectsPage() {
  // Store projects and tasks so we can calculate "X/Y tasks done" per project
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Display 202 / API acceptance feedback for 4 seconds
  const [statusMessage, setStatusMessage] = useState("");

  // Toggle visibility of the modular CreateProject form
  const [isCreating, setIsCreating] = useState(false);

  // Track which project row is currently open in UpdateProject edit mode
  const [editingProjectId, setEditingProjectId] = useState(null);

  // Auto-clear statusMessage after 4 seconds
  useEffect(() => {
    if (!statusMessage) return;

    const timer = setTimeout(() => {
      setStatusMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [statusMessage]);

  // Reusable loader for projects (and tasks for progress bars)
  const fetchProjectsAndTasks = useCallback(
    async ({ showSpinner = false } = {}) => {
      if (showSpinner) {
        setLoading(true);
      }
      setError("");

      try {
        const projRes = await api.get("/projects");
        setProjects(extractList(projRes.data));

        // Fetch tasks separately so project progress still works if /tasks isn't needed
        try {
          const taskRes = await api.get("/tasks");
          setTasks(extractList(taskRes.data));
        } catch {
          setTasks([]);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Failed to load projects from the MyJamJar API.",
        );
      } finally {
        if (showSpinner) {
          setLoading(false);
        }
      }
    },
    [],
  );

  // Load initial data on mount
  useEffect(() => {
    fetchProjectsAndTasks({ showSpinner: true });
  }, [fetchProjectsAndTasks]);

  // Compute task completion counts and progress percentage for a given project
  const getProjectProgress = (project) => {
    const matchingTasks = tasks.filter(
      (task) => String(task.project_id) === String(project.id),
    );
    const total = project.tasks_count ?? matchingTasks.length;
    const done =
      project.completed_tasks_count ??
      matchingTasks.filter(
        (task) =>
          task.status === "done" ||
          task.status === "completed" ||
          Boolean(task.completed),
      ).length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    return { done, total, percent };
  };

  // Shared callbacks for UpdateProject so edit form and pen button stay in sync
  const handleProjectUpdated = async (acceptedMessage) => {
    setError("");
    setStatusMessage(acceptedMessage || "Project update accepted.");
    setEditingProjectId(null);
    await fetchProjectsAndTasks({ showSpinner: false });
  };

  return (
    <div className="container-fluid py-3">
      {/* Breadcrumb back to Dashboard */}
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/" className="text-decoration-none">
              Dashboard
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Projects
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <header className="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 mb-4 border-bottom">
        <div>
          <h1 className="h4 mb-1">Projects</h1>
          <p className="text-muted small mb-0">
            Open a project to see its tasks, milestones and discussion.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setIsCreating((prev) => !prev)}
        >
          {isCreating ? "Close form" : "+ New project"}
        </button>
      </header>

      {/* Modular CreateProject Form */}
      {isCreating && (
        <CreateProject
          onCreated={async (acceptedMessage) => {
            setStatusMessage(
              acceptedMessage || "We have accepted your request.",
            );
            await fetchProjectsAndTasks({ showSpinner: false });
            setIsCreating(false);
          }}
          onCancel={() => setIsCreating(false)}
        />
      )}

      {/* 202 / API Acceptance Banner (auto-dismisses after 4 seconds) */}
      {statusMessage && (
        <div className="alert alert-success" role="status">
          {statusMessage}
        </div>
      )}

      {/* Global Error Banner */}
      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {/* Projects List Container */}
      <div className="projects-list-section overflow-hidden">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : projects.length === 0 ? (
          <div className="alert alert-light border text-muted small">
            No projects found. Click <strong>+ New project</strong> to create
            one.
          </div>
        ) : (
          <ul className="list-group">
            {projects.map((project) => {
              const { done, total, percent } = getProjectProgress(project);
              const isEditing = editingProjectId === project.id;

              return (
                <li
                  key={project.id}
                  className="list-group-item px-3 py-3 overflow-hidden"
                >
                  {isEditing ? (
                    <UpdateProject
                      project={project}
                      isEditing={true}
                      onStartEdit={(id) => setEditingProjectId(id)}
                      onCancelEdit={() => setEditingProjectId(null)}
                      onError={(msg) => setError(msg)}
                      onUpdated={handleProjectUpdated}
                    />
                  ) : (
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-decoration-none text-dark flex-grow-1 min-w-0 overflow-hidden"
                      >
                        <span className="d-block fw-semibold small text-truncate">
                          {project.name || project.title || "Untitled Project"}
                        </span>

                        {project.description && (
                          <span className="d-block text-muted small text-truncate mt-1">
                            {shortenToSixWords(project.description)}
                          </span>
                        )}

                        <span className="d-flex align-items-center gap-3 mt-2">
                          <span
                            className="progress flex-shrink-0"
                            style={{ width: "96px", height: "6px" }}
                          >
                            <span
                              className="progress-bar bg-success"
                              role="progressbar"
                              style={{ width: `${percent}%` }}
                              aria-valuenow={percent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            />
                          </span>
                          <span className="text-muted small">
                            {done}/{total} tasks done
                          </span>
                        </span>
                      </Link>

                      <UpdateProject
                        project={project}
                        isEditing={false}
                        onStartEdit={(id) => setEditingProjectId(id)}
                        onCancelEdit={() => setEditingProjectId(null)}
                        onError={(msg) => setError(msg)}
                        onUpdated={handleProjectUpdated}
                      />

                      <DeleteProject
                        project={project}
                        onError={(msg) => setError(msg)}
                        onDeleted={async (acceptedMessage) => {
                          setError("");
                          setStatusMessage(
                            acceptedMessage || "Project delete accepted.",
                          );
                          await fetchProjectsAndTasks({ showSpinner: false });
                        }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
