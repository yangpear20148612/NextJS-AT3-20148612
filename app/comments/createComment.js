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

  throw new Error(
    "The projects endpoint returned an unexpected response format.",
  );
}

export default function CreateComment({ projectId = "", onCreated, onCancel }) {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectsLoading, setProjectsLoading] = useState(!projectId);
  const [projectLoadError, setProjectLoadError] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  const handleSubmit = async (event) => {
    event.preventDefault();

    const selectedProject = projects.find(
      (project) => String(project.id) === selectedProjectId,
    );
    const commentableId = projectId || selectedProject?.id;
    if (!commentableId) {
      setError("Please select an existing project.");
      return;
    }

    if (!content.trim()) {
      setError("Please enter comment text.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await api.post("/comments", {
        commentable_id: String(commentableId),
        commentable_type: "project",
        content: content.trim(),
      });

      if (onCreated) {
        await onCreated(response.data?.message || "Comment created accepted.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not create comment. Please check the required fields and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="New comment form" className="card mb-3">
      <div className="card-body">
        <h2 className="h5 mb-3">New comment</h2>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            {!projectId && (
              <div className="col-12">
                <label
                  htmlFor="create-comment-project"
                  className="form-label small"
                >
                  Comment on
                </label>
                <select
                  id="create-comment-project"
                  className="form-select form-select-sm"
                  value={selectedProjectId}
                  onChange={(event) => setSelectedProjectId(event.target.value)}
                  disabled={projectsLoading || projects.length === 0}
                  required
                >
                  <option value="">
                    {projectsLoading
                      ? "Loading projects..."
                      : projects.length > 0
                        ? "Select a project..."
                        : "No existing projects"}
                  </option>
                  {projects.map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.name || project.title || project.id}
                    </option>
                  ))}
                </select>
                {projectLoadError && (
                  <div className="form-text text-danger" role="alert">
                    Could not load projects: {projectLoadError}
                  </div>
                )}
              </div>
            )}

            <div className="col-12">
              <label
                htmlFor="create-comment-content"
                className="form-label small"
              >
                Comment
              </label>
              <textarea
                id="create-comment-content"
                className="form-control"
                rows={3}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="d-flex gap-2 mt-3">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={
                submitting ||
                (!projectId && (projectsLoading || projects.length === 0))
              }
            >
              {submitting ? "Adding..." : "Add comment"}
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
