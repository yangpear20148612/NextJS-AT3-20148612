"use client";

import { useState, useEffect } from "react";
import api from "../../lib/api";
import { TASK_STATUS_OPTIONS } from "./taskStatus";

// Normalize array payloads whether the API returns [...] or { data: [...] }
function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function CreateTask({
  defaultProjectId = "",
  onCreated,
  onCancel,
}) {
  // Controlled fields matching POST {{base_url}}/tasks
  const [projectId, setProjectId] = useState(defaultProjectId);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [dueDate, setDueDate] = useState("");
  const [assignedTo, setAssignedTo] = useState("");

  // Optional dropdown options loaded from API for convenience
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Keep projectId synced if parent passes a defaultProjectId
  useEffect(() => {
    if (defaultProjectId) {
      setProjectId(defaultProjectId);
    }
  }, [defaultProjectId]);

  // Load projects (and users if available) so user can pick or type IDs
  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const projRes = await api.get("/projects");
        if (active) {
          const list = extractList(projRes.data);
          setProjects(list);
          if (!defaultProjectId && list.length > 0) {
            setProjectId((prev) => prev || String(list[0].id));
          }
        }
      } catch {
        // Fallback: user can still enter project_id manually
      }

      try {
        const usersRes = await api.get("/users");
        if (active) {
          setUsers(extractList(usersRes.data));
        }
      } catch {
        try {
          const peopleRes = await api.get("/people");
          if (active) {
            setUsers(extractList(peopleRes.data));
          }
        } catch {
          // Fallback: user can enter assigned_to ID manually
        }
      }
    }

    loadOptions();

    return () => {
      active = false;
    };
  }, [defaultProjectId]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setStatus("todo");
    setDueDate("");
    setAssignedTo("");
    setError("");
  };

  const handleCancelClick = () => {
    resetForm();
    if (onCancel) {
      onCancel();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!projectId.trim()) {
      setError("Please select or enter a project ID.");
      return;
    }

    if (!name.trim()) {
      setError("Please enter a task name.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      // Matches Postman: POST {{base_url}}/tasks
      const payload = {
        project_id: projectId.trim(),
        name: name.trim(),
        description: description.trim(),
        status: status.trim() || "todo",
        due_date: dueDate.trim() || null,
        assigned_to: assignedTo.trim() || null,
      };

      const res = await api.post("/tasks", payload);
      const acceptedMessage =
        res.data?.message || "We have accepted your request.";

      resetForm();

      if (onCreated) {
        await onCreated(acceptedMessage);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not create task. Please check all required fields and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="New task form" className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5 mb-3">New task</h2>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            {/* Project (project_id) */}
            <div className="col-12 col-md-6">
              <label
                htmlFor="create-task-project"
                className="form-label fw-medium small"
              >
                Project
              </label>
              {projects.length > 0 ? (
                <select
                  id="create-task-project"
                  className="form-select form-select-sm"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                >
                  <option value="">Select a project...</option>
                  {projects.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name || proj.title || proj.id}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="create-task-project"
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Enter project ID"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                />
              )}
            </div>

            {/* Task Name (name) */}
            <div className="col-12 col-md-6">
              <label
                htmlFor="create-task-name"
                className="form-label fw-medium small"
              >
                Task Name
              </label>
              <input
                id="create-task-name"
                type="text"
                className="form-control form-control-sm"
                placeholder="Enter a task name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Status (status) */}
            <div className="col-12 col-md-4">
              <label
                htmlFor="create-task-status"
                className="form-label fw-medium small"
              >
                Status
              </label>
              <select
                id="create-task-status"
                className="form-select form-select-sm"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {TASK_STATUS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Due Date (due_date -> YYYY-MM-DD) */}
            <div className="col-12 col-md-4">
              <label
                htmlFor="create-task-due-date"
                className="form-label fw-medium small"
              >
                Due Date
              </label>
              <input
                id="create-task-due-date"
                type="date"
                className="form-control form-control-sm"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            {/* Assigned To (assigned_to) */}
            <div className="col-12 col-md-4">
              <label
                htmlFor="create-task-assigned-to"
                className="form-label fw-medium small"
              >
                Assigned To (User ID)
              </label>
              {users.length > 0 ? (
                <select
                  id="create-task-assigned-to"
                  className="form-select form-select-sm"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                >
                  <option value="">Unassigned (optional)</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name || user.email || user.id}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="create-task-assigned-to"
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Optional user ID"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                />
              )}
            </div>

            {/* Description (description) */}
            <div className="col-12">
              <label
                htmlFor="create-task-description"
                className="form-label fw-medium small"
              >
                Description
              </label>
              <textarea
                id="create-task-description"
                rows={3}
                className="form-control form-control-sm"
                placeholder="Describe the task"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="d-flex gap-2 mt-3">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? "Adding..." : "Add task"}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={handleCancelClick}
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
