"use client";

import { useState } from "react";
import api from "../../lib/api";

// Pen icon for the edit button
function EditIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 512 512"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M352.9 21.2L308 66.1 445.9 204 490.8 159.1C504.4 145.6 512 127.2 512 108s-7.6-37.6-21.2-51.1L455.1 21.2C441.6 7.6 423.2 0 404 0s-37.6 7.6-51.1 21.2zM274.1 100L58.9 315.1c-10.7 10.7-18.5 24.1-22.6 38.7L.9 481.6c-2.3 8.3 0 17.3 6.2 23.4s15.1 8.5 23.4 6.2l127.8-35.5c14.6-4.1 27.9-11.8 38.7-22.6L412 237.9 274.1 100z" />
    </svg>
  );
}

export default function UpdateProject({
  project,
  isEditing,
  onStartEdit,
  onCancelEdit,
  onUpdated,
  onError,
}) {
  // Controlled fields for editing the project's name and description
  const [name, setName] = useState(project?.name || project?.title || "");
  const [description, setDescription] = useState(project?.description || "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Populate inputs with the latest project values when opening edit mode
  const handleOpenEdit = () => {
    setName(project?.name || project?.title || "");
    setDescription(project?.description || "");
    setFormError("");
    if (onStartEdit) {
      onStartEdit(project.id);
    }
  };

  // Reset local form error and exit edit mode
  const handleCancel = () => {
    setFormError("");
    if (onCancelEdit) {
      onCancelEdit();
    }
  };

  // Send PUT /projects/:project_id with { name, description }
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setFormError("Project name cannot be empty.");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      // Matches Postman: PUT {{base_url}}/projects/{{project_id}}
      const res = await api.put(`/projects/${project.id}`, {
        name: name.trim(),
        description: description.trim(),
      });

      const acceptedMessage = res.data?.message || "Project update accepted.";

      if (onUpdated) {
        await onUpdated(acceptedMessage, project.id);
      }
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to update project.";
      setFormError(message);
      if (onError) {
        onError(message);
      }
    } finally {
      setSaving(false);
    }
  };

  // When not actively editing this row, render just the edit pen button
  if (!isEditing) {
    return (
      <button
        type="button"
        aria-label="Edit project"
        title="Edit project"
        className="btn btn-outline-secondary btn-sm flex-shrink-0"
        onClick={handleOpenEdit}
      >
        <EditIcon />
      </button>
    );
  }

  // When editing this row, render the inline update form
  return (
    <form onSubmit={handleSubmit} className="w-100">
      {formError && (
        <div className="alert alert-danger py-2 small" role="alert">
          {formError}
        </div>
      )}

      <div className="mb-2">
        <label
          htmlFor={`update-project-name-${project.id}`}
          className="form-label small fw-medium mb-1"
        >
          Project Name
        </label>
        <input
          id={`update-project-name-${project.id}`}
          type="text"
          className="form-control form-control-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="mb-2">
        <label
          htmlFor={`update-project-description-${project.id}`}
          className="form-label small fw-medium mb-1"
        >
          Description
        </label>
        <textarea
          id={`update-project-description-${project.id}`}
          rows={3}
          className="form-control form-control-sm"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="d-flex gap-2">
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={handleCancel}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
