"use client";

import { useEffect, useRef, useState } from "react";
import api from "../../lib/api";
import { normalizeTaskStatus, TASK_STATUS_OPTIONS } from "./taskStatus";
import ChecklistItems from "../checklist-items/checklist-items";
import ListTaskComments from "../comments/listTaskComments";
import styles from "./UpdateTask.module.css";

function extractList(payload, resourceName) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (Array.isArray(payload?.data)) {
    return payload.data;
  }
  throw new Error(
    `The ${resourceName} endpoint returned an unexpected response.`,
  );
}

function getUserLabel(user) {
  const email =
    typeof user?.email === "string" ? user.email : user?.email?.address;
  return user?.name || email || "Unnamed user";
}

function getTaskFields(task) {
  const assignedTo =
    typeof task.assigned_to === "object"
      ? task.assigned_to?.id
      : task.assigned_to;

  return {
    projectId: String(task.project_id || task.project?.id || ""),
    name: task.name || task.title || "",
    description: task.description || "",
    status: normalizeTaskStatus(task),
    dueDate: String(task.due_date || task.deadline || task.dueDate || "").slice(
      0,
      10,
    ),
    assignedTo: assignedTo ? String(assignedTo) : "",
  };
}

export default function UpdateTask({ task, onUpdated }) {
  const [isEditing, setIsEditing] = useState(false);
  const [fields, setFields] = useState(() => getTaskFields(task));
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const editButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const restoreFocus = useRef(false);

  useEffect(() => {
    setFields(getTaskFields(task));
  }, [task]);

  useEffect(() => {
    if (!isEditing) {
      return undefined;
    }

    let active = true;

    async function loadOptions() {
      setOptionsLoading(true);
      setOptionsError("");
      const optionErrors = [];
      let projectOptions = [];
      let userOptions = [];

      try {
        const response = await api.get("/projects");
        projectOptions = extractList(response.data, "projects");
      } catch {
        optionErrors.push(
          "Could not load projects. The current project remains selected.",
        );
      }

      const currentProjectId = String(
        task.project_id || task.project?.id || "",
      );
      if (
        currentProjectId &&
        !projectOptions.some(
          (project) => String(project.id) === currentProjectId,
        )
      ) {
        projectOptions = [
          {
            id: currentProjectId,
            name: task.project?.name || task.project?.title || "Current project",
          },
          ...projectOptions,
        ];
      }

      try {
        const response = await api.get("/users");
        userOptions = extractList(response.data, "users");
      } catch {
        try {
          const response = await api.get("/people");
          userOptions = extractList(response.data, "people");
        } catch {
          optionErrors.push(
            "Could not load assignees. You can keep or clear the current assignee.",
          );
        }
      }

      const currentAssignee = task.assigned_to;
      const currentAssigneeId =
        typeof currentAssignee === "object"
          ? currentAssignee?.id
          : currentAssignee;
      if (
        currentAssigneeId &&
        !userOptions.some(
          (user) => String(user.id) === String(currentAssigneeId),
        )
      ) {
        userOptions = [
          {
            id: String(currentAssigneeId),
            name:
              typeof currentAssignee === "object"
                ? getUserLabel(currentAssignee)
                : "Current assignee",
          },
          ...userOptions,
        ];
      }

      if (active) {
        setProjects(projectOptions);
        setUsers(userOptions);
        setOptionsError(optionErrors.join(" "));
        setOptionsLoading(false);
      }
    }

    loadOptions();

    return () => {
      active = false;
    };
  }, [isEditing, task]);

  useEffect(() => {
    if (isEditing) {
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
      restoreFocus.current = true;
    } else if (restoreFocus.current) {
      editButtonRef.current?.focus();
      restoreFocus.current = false;
    }
  }, [isEditing]);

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
      setError("Please select a project.");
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
        projects.find(
          (project) => String(project.id) === payload.project_id,
        ) || null,
      assigned_to:
        users.find(
          (user) => String(user.id) === String(payload.assigned_to || ""),
        ) || null,
    };
    const acceptedMessage =
      response.data?.message || "Task update accepted.";

    setIsEditing(false);
    setSubmitting(false);
    onUpdated?.(updatedTask, acceptedMessage);
  };

  return (
    <>
      <button
        ref={editButtonRef}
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

      {isEditing && (
        <dialog
          ref={dialogRef}
          className={styles.dialog}
          aria-labelledby={`edit-task-title-${task.id}`}
          onCancel={(event) => {
            event.preventDefault();
            if (!submitting) handleCancel();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              if (!submitting) handleCancel();
            }
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              handleCancel();
            }
          }}
        >
          <form
            className={`modal-content ${styles.dialogContent}`}
            onSubmit={handleSubmit}
          >
            <div className={`modal-header ${styles.dialogHeader}`}>
              <h2
                className="modal-title fs-5"
                id={`edit-task-title-${task.id}`}
              >
                Edit task
              </h2>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={handleCancel}
                disabled={submitting}
              />
            </div>

            <div className={`modal-body ${styles.dialogBody} p-4`}>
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
              <div className="row g-3 m-2 gap-2">
                <div className="col-12">
                  <label
                    className="form-label small"
                    htmlFor={`task-project-${task.id}`}
                  >
                    Project
                  </label>
                  <select
                    id={`task-project-${task.id}`}
                    name="projectId"
                    className="form-select"
                    value={fields.projectId}
                    onChange={updateField}
                    required
                    autoFocus
                    disabled={optionsLoading}
                  >
                    {fields.projectId &&
                      !projects.some(
                        (project) =>
                          String(project.id) === fields.projectId,
                      ) && (
                        <option value={fields.projectId}>
                          Current project
                        </option>
                      )}
                    {projects.map((project) => (
                      <option key={project.id} value={String(project.id)}>
                        {project.name || project.title || "Unnamed project"}
                      </option>
                    ))}
                    {!fields.projectId && (
                      <option value="">Select a project...</option>
                    )}
                  </select>
                </div>
                <div className="col-12">
                  <label
                    className="form-label small"
                    htmlFor={`task-name-${task.id}`}
                  >
                    Task name
                  </label>
                  <input
                    id={`task-name-${task.id}`}
                    name="name"
                    className="form-control"
                    value={fields.name}
                    onChange={updateField}
                    required
                  />
                </div>
                <div className="col-12">
                  <label
                    className="form-label small"
                    htmlFor={`task-status-${task.id}`}
                  >
                    Status
                  </label>
                  <select
                    id={`task-status-${task.id}`}
                    name="status"
                    className="form-select"
                    value={fields.status}
                    onChange={updateField}
                  >
                    {TASK_STATUS_OPTIONS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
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
                    className="form-control"
                    value={fields.dueDate}
                    onChange={updateField}
                  />
                </div>
                <div className="col-12">
                  <label
                    className="form-label small"
                    htmlFor={`task-assigned-to-${task.id}`}
                  >
                    Assigned to
                  </label>
                  <select
                    id={`task-assigned-to-${task.id}`}
                    name="assignedTo"
                    className="form-select"
                    value={fields.assignedTo}
                    onChange={updateField}
                    disabled={optionsLoading}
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
                  <ChecklistItems taskId={task.id} />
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
                    rows={3}
                    className="form-control"
                    value={fields.description}
                    onChange={updateField}
                  />
                </div>
                <div className="col-12">
                  <ListTaskComments taskId={task.id} />
                </div>
              </div>
            </div>

            <div className={`modal-footer ${styles.dialogFooter}`}>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={handleCancel}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || optionsLoading}
              >
                {submitting ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}