"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";

function extractProjects(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error("The projects endpoint returned an unexpected response format.");
}

export default function CreateMilestone({
  projectId = "",
  workspaceId = "",
  onCreated,
  onCancel,
}) {
  const [selectedProjectId, setSelectedProjectId] = useState(projectId);
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(!projectId);
  const [projectLoadError, setProjectLoadError] = useState("");
  const [workspace, setWorkspace] = useState(workspaceId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [completedAt, setCompletedAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedProjectId(projectId);
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      return;
    }

    let active = true;

    async function loadProjects() {
      try {
        const response = await api.get("/projects");
        const projectList = extractProjects(response.data);
        if (active) {
          setProjects(projectList);
        }
      } catch (err) {
        if (active) {
          setProjectLoadError(
            err.response?.data?.message ||
              err.message ||
              "Could not load projects.",
          );
        }
      } finally {
        if (active) {
          setProjectsLoading(false);
        }
      }
    }

    loadProjects();

    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    setWorkspace(workspaceId);
  }, [workspaceId]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedProjectId.trim()) {
      setError("Please enter a project ID.");
      return;
    }

    if (!workspace.trim()) {
      setError("Please enter a workspace ID.");
      return;
    }

    if (!title.trim()) {
      setError("Please enter a milestone title.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const payload = {
        project_id: selectedProjectId.trim(),
        workspace_id: workspace.trim(),
        title: title.trim(),
        description: description.trim(),
        due_date: dueDate || null,
        completed_at: completedAt || null,
      };
      const response = await api.post("/milestones", payload);
      const responseMilestone =
        response.data?.data?.milestone ||
        response.data?.milestone ||
        (response.data?.data?.id
          ? response.data.data
          : response.data?.id
            ? response.data
            : {});
      const selectedProject = projects.find(
        (project) => String(project.id) === payload.project_id,
      );
      const createdMilestone = {
        ...payload,
        ...responseMilestone,
        project:
          responseMilestone.project ||
          selectedProject ||
          (projectId ? { id: selectedProjectId } : null),
        workspace:
          responseMilestone.workspace ||
          selectedProject?.workspace ||
          { id: payload.workspace_id },
      };
      const hasServerId = Boolean(createdMilestone.id);

      if (onCreated) {
        await onCreated(
          response.data?.message || "We have accepted your request.",
          {
            ...createdMilestone,
            id: createdMilestone.id || `pending-${Date.now()}`,
            _optimistic: !hasServerId,
            _localCreated: true,
          },
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not create milestone. Please check the required fields and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="New milestone form" className="card mb-3">
      <div className="card-body">
        <h4 className="h6 mb-3">New milestone</h4>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!projectId && (
            <div className="mb-3">
              <label
                htmlFor="create-milestone-project"
                className="form-label small"
              >
                Project
              </label>
              {projectsLoading ? (
                <select
                  id="create-milestone-project"
                  className="form-select form-select-sm"
                  value=""
                  disabled
                >
                  <option>Loading projects...</option>
                </select>
              ) : projects.length > 0 ? (
                <select
                  id="create-milestone-project"
                  className="form-select form-select-sm"
                  value={selectedProjectId}
                  onChange={(event) => {
                    const id = event.target.value;
                    const selectedProject = projects.find(
                      (item) => String(item.id) === id,
                    );
                    setSelectedProjectId(id);
                    setWorkspace(
                      selectedProject?.workspace_id ||
                        selectedProject?.workspace?.id ||
                        "",
                    );
                  }}
                  required
                >
                  <option value="">Select a project...</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name || project.title || project.id}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="create-milestone-project"
                  type="text"
                  className="form-control form-control-sm"
                  value={selectedProjectId}
                  onChange={(event) =>
                    setSelectedProjectId(event.target.value)
                  }
                  placeholder="Enter project ID"
                  required
                />
              )}
              {projectLoadError && (
                <div className="form-text text-warning">
                  Could not load projects. Enter the project ID manually.
                </div>
              )}
            </div>
          )}

          <div className="mb-3">
            <label
              htmlFor="create-milestone-workspace"
              className="form-label small"
            >
              Workspace ID
            </label>
            <input
              id="create-milestone-workspace"
              type="text"
              className="form-control form-control-sm"
              value={workspace}
              onChange={(event) => setWorkspace(event.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label
              htmlFor="create-milestone-title"
              className="form-label small"
            >
              Title
            </label>
            <input
              id="create-milestone-title"
              type="text"
              className="form-control form-control-sm"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label
              htmlFor="create-milestone-description"
              className="form-label small"
            >
              Description
            </label>
            <textarea
              id="create-milestone-description"
              className="form-control form-control-sm"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className="row g-3 mb-3">
            <div className="col-12 col-sm-6">
              <label
                htmlFor="create-milestone-due-date"
                className="form-label small"
              >
                Due date
              </label>
              <input
                id="create-milestone-due-date"
                type="date"
                className="form-control form-control-sm"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
            <div className="col-12 col-sm-6">
              <label
                htmlFor="create-milestone-completed-at"
                className="form-label small"
              >
                Completed date
              </label>
              <input
                id="create-milestone-completed-at"
                type="date"
                className="form-control form-control-sm"
                value={completedAt}
                onChange={(event) => setCompletedAt(event.target.value)}
              />
            </div>
          </div>

          <div className="d-flex gap-2">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? "Adding..." : "Create milestone"}
            </button>
            {onCancel && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onCancel}
                disabled={submitting}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}