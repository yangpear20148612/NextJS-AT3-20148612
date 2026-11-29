"use client";

import {
  useState,
  useEffect,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import Link from "next/link";
import api from "../../lib/api";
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

const ListProjects = forwardRef(function ListProjects(
  { onStatusMessage, onError },
  ref,
) {
  // Store projects and tasks so we can calculate "X/Y tasks done" per project
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  // Track which project row is currently open in UpdateProject edit mode
  const [editingProjectId, setEditingProjectId] = useState(null);

  // Fetch GET /projects (and optionally /tasks for progress bars)
  const fetchProjectsAndTasks = useCallback(
    async ({ showSpinner = false } = {}) => {
      if (showSpinner) {
        setLoading(true);
      }
      setListError("");

      try {
        // Matches Postman: GET {{base_url}}/projects
        const projRes = await api.get("/projects");
        setProjects(extractList(projRes.data));

        // Fetch tasks separately so project list still works if /tasks isn't needed
        try {
          const taskRes = await api.get("/tasks");
          setTasks(extractList(taskRes.data));
        } catch {
          setTasks([]);
        }
      } catch (err) {
        const message =
          err.response?.data?.message ||
          "Failed to load projects from the MyJamJar API.";
        setListError(message);
        if (onError) {
          onError(message);
        }
      } finally {
        if (showSpinner) {
          setLoading(false);
        }
      }
    },
    [onError],
  );

  // Expose refresh() to parent (e.g., after CreateProject submits)
  useImperativeHandle(
    ref,
    () => ({
      refresh: (options) => fetchProjectsAndTasks(options),
    }),
    [fetchProjectsAndTasks],
  );

  // Load initial projects on mount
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

  // Shared handler when UpdateProject completes a 202 update
  const handleProjectUpdated = async (acceptedMessage) => {
    setEditingProjectId(null);
    if (onStatusMessage) {
      onStatusMessage(acceptedMessage || "Project update accepted.");
    }
    await fetchProjectsAndTasks({ showSpinner: false });
  };

  return (
    <div className="projects-list-section overflow-hidden">
      {listError && (
        <div className="alert alert-warning" role="alert">
          {listError}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : projects.length === 0 ? (
        <div className="alert alert-light border text-muted small">
          No projects found. Click <strong>+ New project</strong> to create one.
        </div>
      ) : (
        <ul className="list-group">
          {projects.map((project) => {
            const { done, total, percent } = getProjectProgress(project);
            const isEditing = editingProjectId === project.id;
            const createdLabel = project.created?.human || "";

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
                    onError={(msg) => {
                      if (onError) onError(msg);
                    }}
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

                      <span className="d-flex flex-wrap align-items-center gap-3 mt-2">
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
                        {createdLabel && (
                          <span className="text-muted small">
                            Created {createdLabel}
                          </span>
                        )}
                      </span>
                    </Link>

                    <UpdateProject
                      project={project}
                      isEditing={false}
                      onStartEdit={(id) => setEditingProjectId(id)}
                      onCancelEdit={() => setEditingProjectId(null)}
                      onError={(msg) => {
                        if (onError) onError(msg);
                      }}
                      onUpdated={handleProjectUpdated}
                    />

                    <DeleteProject
                      project={project}
                      onError={(msg) => {
                        if (onError) onError(msg);
                      }}
                      onDeleted={async (acceptedMessage) => {
                        if (onStatusMessage) {
                          onStatusMessage(
                            acceptedMessage || "Project delete accepted.",
                          );
                        }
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
  );
});

export default ListProjects;
