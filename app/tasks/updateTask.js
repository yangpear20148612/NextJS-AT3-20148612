"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";

function getTaskFields(task) {
  const assignedTo =
    typeof task.assigned_to === "object"
      ? task.assigned_to?.id
      : task.assigned_to;

  return {
    projectId: String(task.project_id || task.project?.id || ""),
    name: task.name || task.title || "",
    description: task.description || "",
    status: task.status || "pending",
    dueDate: String(task.due_date || task.deadline || task.dueDate || "").slice(
      0,
      10,
    ),
    assignedTo: assignedTo ? String(assignedTo) : "",
  };
}

const statusOptions = [
  ["pending", "Pending"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
];

export default function UpdateTask({ task, onUpdated }) {
  const [isEditing, setIsEditing] = useState(false);
  const [fields, setFields] = useState(() => getTaskFields(task));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setFields(getTaskFields(task));
  }, [task]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  };

  const handleCancel = () => {
    setFields(getTaskFields(task));
    setError("");
    setIsEditing(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!task?.id) {
      setError("Cannot update a task without its ID.");
      return;
    }

    const payload = {
      project_id: fields.projectId.trim(),
      name: fields.name.trim(),
      description: fields.description.trim(),
      status: fields.status,
      due_date: fields.dueDate || null,
      assigned_to: fields.assignedTo.trim() || null,
    };

    if (!payload.project_id) {
      setError("Please enter a project ID.");
      return;
    }

    if (!payload.name) {
      setError("Please enter a task name.");
      return;
    }

    setSubmitting(true);
    setError("");

    let response;
    try {
      response = await api.put(
        `/tasks/${encodeURIComponent(task.id)}`,
        payload,
      );
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Could not update task.",
      );
      setSubmitting(false);
      return;
    }

    const updatedTask = {
      ...task,
      ...payload,
      title: payload.name,
      project:
        String(task.project?.id || task.project_id || "") === payload.project_id
          ? task.project
          : null,
    };
    const acceptedMessage =
      response.data?.message || "Task update accepted.";

    setIsEditing(false);
    setSubmitting(false);
    onUpdated?.(updatedTask, acceptedMessage);
  };

  if (!isEditing) {
    return (
      <button
        type="button"
        className="btn btn-outline-primary btn-sm flex-shrink-0"
        aria-label={`Edit ${task.name || task.title || "task"}`}
        onClick={() => {
          setError("");
          setIsEditing(true);
        }}
      >
        Edit
      </button>
    );
  }

  const availableStatuses = statusOptions.some(
    ([value]) => value === fields.status,
  )
    ? statusOptions
    : [[fields.status, fields.status.replace(/_/g, " ")], ...statusOptions];

  return (
    <form className="mt-3 p-3 border rounded bg-light" onSubmit={handleSubmit}>
      {error && (
        <div className="alert alert-danger py-2 small" role="alert">
          {error}
        </div>
      )}
      <div className="row g-2">
        <div className="col-12 col-md-6">
          <label className="form-label small" htmlFor={`task-project-${task.id}`}>
            Project ID
          </label>
          <input
            id={`task-project-${task.id}`}
            name="projectId"
            className="form-control form-control-sm"
            value={fields.projectId}
            onChange={updateField}
            required
          />
        </div>
        <div className="col-12 col-md-6">
          <label className="form-label small" htmlFor={`task-name-${task.id}`}>
            Task name
          </label>
          <input
            id={`task-name-${task.id}`}
            name="name"
            className="form-control form-control-sm"
            value={fields.name}
            onChange={updateField}
            required
          />
        </div>
        <div className="col-12 col-md-4">
          <label className="form-label small" htmlFor={`task-status-${task.id}`}>
            Status
          </label>
          <select
            id={`task-status-${task.id}`}
            name="status"
            className="form-select form-select-sm"
            value={fields.status}
            onChange={updateField}
          >
            {availableStatuses.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-4">
          <label
            className="form-label small"
            htmlFor={`task-due-date-${task.id}`}
          >
            Due date
          </label>
          <input
            id={`task-due-date-${task.id}`}
            name="dueDate"
            type="date"
            className="form-control form-control-sm"
            value={fields.dueDate}
            onChange={updateField}
          />
        </div>
        <div className="col-12 col-md-4">
          <label
            className="form-label small"
            htmlFor={`task-assigned-to-${task.id}`}
          >
            Assigned to (user ID)
          </label>
          <input
            id={`task-assigned-to-${task.id}`}
            name="assignedTo"
            className="form-control form-control-sm"
            value={fields.assignedTo}
            onChange={updateField}
          />
        </div>
        <div className="col-12">
          <label
            className="form-label small"
            htmlFor={`task-description-${task.id}`}
          >
            Description
          </label>
          <textarea
            id={`task-description-${task.id}`}
            name="description"
            rows={2}
            className="form-control form-control-sm"
            value={fields.description}
            onChange={updateField}
          />
        </div>
      </div>
      <div className="d-flex gap-2 mt-3">
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={submitting}
        >
          {submitting ? "Saving..." : "Save changes"}
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={handleCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}