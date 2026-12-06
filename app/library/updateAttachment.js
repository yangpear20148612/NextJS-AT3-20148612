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

function getProjectId(attachment) {
  return String(attachment.project_id || attachment.project?.id || "");
}

function getAssigneeId(attachment) {
  const assignedTo = attachment.assigned_to;
  return assignedTo && typeof assignedTo === "object"
    ? String(assignedTo.id || "")
    : String(assignedTo || "");
}

export default function UpdateAttachment({
  attachment,
  onUpdated,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [projectId, setProjectId] = useState(getProjectId(attachment));
  const [name, setName] = useState(
    attachment.name || attachment.title || attachment.file_name || "",
  );
  const [description, setDescription] = useState(
    attachment.description || "",
  );
  const [status, setStatus] = useState(attachment.status || "todo");
  const [dueDate, setDueDate] = useState(
    String(attachment.due_date || "").slice(0, 10),
  );
  const [assignedTo, setAssignedTo] = useState(getAssigneeId(attachment));
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isEditing) {
      return undefined;
    }

    let active = true;

    async function loadOptions() {
      setLoadingOptions(true);
      setOptionsError("");
      const optionErrors = [];

      try {
        const response = await api.get("/projects");
        const projectList = extractList(response.data, "projects");
        if (active) {
          setProjects(projectList);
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
          optionErrors.push("Could not load assignees.");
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
  }, [isEditing]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!attachment.id || attachment._optimistic || !projectId) {
      setError("A saved attachment and project are required to update it.");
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
      const response = await api.put(
        `/attachments/${encodeURIComponent(attachment.id)}`,
        payload,
      );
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
      const updatedAttachment = {
        ...attachment,
        ...payload,
        ...responseAttachment,
        project:
          responseAttachment.project ||
          selectedProject ||
          (getProjectId(attachment) === projectId
            ? attachment.project
            : null),
        assigned_to: Object.prototype.hasOwnProperty.call(
          responseAttachment,
          "assigned_to",
        )
          ? responseAttachment.assigned_to
          : selectedUser ||
            (assignedTo === getAssigneeId(attachment)
              ? attachment.assigned_to
              : assignedTo || null),
      };

      onUpdated?.(
        response.data?.message || "Attachment update accepted.",
        updatedAttachment,
      );
      setIsEditing(false);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Could not update the attachment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const projectIdIsMissing =
    projectId && !projects.some((project) => String(project.id) === projectId);
  const assigneeIdIsMissing =
    assignedTo && !users.some((user) => String(user.id) === assignedTo);

  return (
    <>
      <button
        type="button"
        className="btn btn-outline-primary btn-sm"
        disabled={!attachment.id || attachment._optimistic}
        onClick={() => {
          setError("");
          setIsEditing(true);
        }}
      >
        Edit
      </button>
      {isEditing && (
        <>
          <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`edit-attachment-title-${attachment.id}`}
          >
            <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <h2
                    id={`edit-attachment-title-${attachment.id}`}
                    className="modal-title fs-5"
                  >
                    Edit attachment
                  </h2>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setIsEditing(false)}
                    disabled={submitting}
                  />
                </div>
                <div className="modal-body">
                  {error && (
                    <div
                      className="alert alert-danger py-2 small"
                      role="alert"
                    >
                      {error}
                    </div>
                  )}
                  {optionsError && (
                    <div
                      className="alert alert-warning py-2 small"
                      role="alert"
                    >
                      {optionsError}
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <label
                          htmlFor={`edit-attachment-project-${attachment.id}`}
                          className="form-label small"
                        >
                          Project
                        </label>
                        <select
                          id={`edit-attachment-project-${attachment.id}`}
                          className="form-select"
                          value={projectId}
                          onChange={(event) =>
                            setProjectId(event.target.value)
                          }
                          disabled={loadingOptions || projects.length === 0}
                          required
                        >
                          {projectIdIsMissing && (
                            <option value={projectId}>
                              {attachment.project?.name || "Current project"}
                            </option>
                          )}
                          {projects.length === 0 && !projectIdIsMissing ? (
                            <option value="">No projects available</option>
                          ) : (
                            projects.map((project) => (
                              <option
                                key={project.id}
                                value={String(project.id)}
                              >
                                {project.name ||
                                  project.title ||
                                  "Unnamed project"}
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label
                          htmlFor={`edit-attachment-name-${attachment.id}`}
                          className="form-label small"
                        >
                          Name
                        </label>
                        <input
                          id={`edit-attachment-name-${attachment.id}`}
                          className="form-control"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          required
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label
                          htmlFor={`edit-attachment-status-${attachment.id}`}
                          className="form-label small"
                        >
                          Status
                        </label>
                        <select
                          id={`edit-attachment-status-${attachment.id}`}
                          className="form-select"
                          value={status}
                          onChange={(event) => setStatus(event.target.value)}
                        >
                          {!TASK_STATUS_OPTIONS.some(
                            (option) => option.value === status,
                          ) && (
                            <option value={status}>
                              {status.replace(/_/g, " ")}
                            </option>
                          )}
                          {TASK_STATUS_OPTIONS.map(({ value, label }) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12 col-md-6">
                        <label
                          htmlFor={`edit-attachment-due-date-${attachment.id}`}
                          className="form-label small"
                        >
                          Due date
                        </label>
                        <input
                          id={`edit-attachment-due-date-${attachment.id}`}
                          type="date"
                          className="form-control"
                          value={dueDate}
                          onChange={(event) => setDueDate(event.target.value)}
                        />
                      </div>

                      <div className="col-12 col-md-6">
                        <label
                          htmlFor={`edit-attachment-assignee-${attachment.id}`}
                          className="form-label small"
                        >
                          Assigned to
                        </label>
                        <select
                          id={`edit-attachment-assignee-${attachment.id}`}
                          className="form-select"
                          value={assignedTo}
                          onChange={(event) => setAssignedTo(event.target.value)}
                          disabled={loadingOptions}
                        >
                          <option value="">Unassigned</option>
                          {assigneeIdIsMissing && (
                            <option value={assignedTo}>
                              {typeof attachment.assigned_to === "object"
                                ? getUserLabel(attachment.assigned_to)
                                : "Current assignee"}
                            </option>
                          )}
                          {users.map((user) => (
                            <option key={user.id} value={String(user.id)}>
                              {getUserLabel(user)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-12">
                        <label
                          htmlFor={`edit-attachment-description-${attachment.id}`}
                          className="form-label small"
                        >
                          Description
                        </label>
                        <textarea
                          id={`edit-attachment-description-${attachment.id}`}
                          className="form-control"
                          rows={3}
                          value={description}
                          onChange={(event) =>
                            setDescription(event.target.value)
                          }
                        />
                      </div>
                    </div>

                    <div className="d-flex gap-2 mt-3">
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={
                          submitting ||
                          loadingOptions ||
                          !projectId ||
                          (projects.length === 0 && !projectIdIsMissing)
                        }
                      >
                        {submitting ? "Saving..." : "Save changes"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={() => setIsEditing(false)}
                        disabled={submitting}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      )}
    </>
  );
}