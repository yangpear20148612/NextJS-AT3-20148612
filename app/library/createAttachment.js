"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";
import { TASK_STATUS_OPTIONS } from "../tasks/taskStatus";

function extractList(payload, resourceName) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  throw new Error(
    `The ${resourceName} endpoint returned an unexpected response format.`,
  );
}

function getUserLabel(user) {
  const email =
    typeof user?.email === "string" ? user.email : user?.email?.address;
  return user?.name || email || "Unnamed user";
}

export default function CreateAttachment({ onCreated, onCancel }) {
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [dueDate, setDueDate] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      const optionErrors = [];
      try {
        const response = await api.get("/projects");
        const projectList = extractList(response.data, "projects");
        if (active) {
          setProjects(projectList);
          if (projectList.length > 0) {
            setProjectId(String(projectList[0].id));
          }
        }
      } catch {
        optionErrors.push("Could not load projects.");
      }

      try {
        const response = await api.get("/users");
        if (active) {
          setUsers(extractList(response.data, "users"));
        }
      } catch {
        try {
          const response = await api.get("/people");
          if (active) {
            setUsers(extractList(response.data, "people"));
          }
        } catch {
          optionErrors.push(
            "Could not load assignees; you can still leave this item unassigned.",
          );
        }
      }

      if (active) {
        setOptionsError(optionErrors.join(" "));
        setLoadingOptions(false);
      }
    }

    loadOptions();

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!projectId) {
      setError("Please select a project.");
      return;
    }
    if (!name.trim()) {
      setError("Please enter a name.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const payload = {
        project_id: projectId,
        name: name.trim(),
        description: description.trim(),
        status,
        due_date: dueDate || null,
        assigned_to: assignedTo || null,
      };
      const response = await api.post("/attachments", payload);
      const responseAttachment =
        response.data?.data?.attachment ||
        response.data?.attachment ||
        (response.data?.data?.id
          ? response.data.data
          : response.data?.id
            ? response.data
            : {});
      const selectedProject = projects.find(
        (project) => String(project.id) === projectId,
      );
      const selectedUser = users.find(
        (user) => String(user.id) === assignedTo,
      );
      const createdAttachment = {
        ...payload,
        ...responseAttachment,
        project: responseAttachment.project || selectedProject || null,
        assigned_to:
          responseAttachment.assigned_to &&
          typeof responseAttachment.assigned_to === "object"
            ? responseAttachment.assigned_to
            : selectedUser || null,
      };

      await onCreated?.(
        response.data?.message || "Attachment creation accepted.",
        createdAttachment,
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Could not create the attachment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="New attachment form" className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5 mb-3">New attachment</h2>
        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}
        {optionsError && (
          <div className="alert alert-warning py-2 small" role="alert">
            {optionsError}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label
                htmlFor="create-attachment-project"
                className="form-label small"
              >
                Project
              </label>
              <select
                id="create-attachment-project"
                className="form-select"
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
                disabled={loadingOptions || projects.length === 0}
                required
              >
                {projects.length === 0 ? (
                  <option value="">No projects available</option>
                ) : (
                  projects.map((project) => (
                    <option key={project.id} value={String(project.id)}>
                      {project.name || project.title || "Unnamed project"}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="col-12 col-md-6">
              <label
                htmlFor="create-attachment-name"
                className="form-label small"
              >
                Name
              </label>
              <input
                id="create-attachment-name"
                className="form-control"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>

            <div className="col-12 col-md-6">
              <label
                htmlFor="create-attachment-status"
                className="form-label small"
              >
                Status
              </label>
              <select
                id="create-attachment-status"
                className="form-select"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                {TASK_STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-6">
              <label
                htmlFor="create-attachment-due-date"
                className="form-label small"
              >
                Due date
              </label>
              <input
                id="create-attachment-due-date"
                type="date"
                className="form-control"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>

            <div className="col-12 col-md-6">
              <label
                htmlFor="create-attachment-assignee"
                className="form-label small"
              >
                Assigned to
              </label>
              <select
                id="create-attachment-assignee"
                className="form-select"
                value={assignedTo}
                onChange={(event) => setAssignedTo(event.target.value)}
                disabled={loadingOptions || users.length === 0}
              >
                <option value="">Unassigned</option>
                {users.map((user) => (
                  <option key={user.id} value={String(user.id)}>
                    {getUserLabel(user)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12">
              <label
                htmlFor="create-attachment-description"
                className="form-label small"
              >
                Description
              </label>
              <textarea
                id="create-attachment-description"
                className="form-control"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </div>

          <div className="d-flex gap-2 mt-3">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting || loadingOptions || projects.length === 0}
            >
              {submitting ? "Creating..." : "Create attachment"}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}