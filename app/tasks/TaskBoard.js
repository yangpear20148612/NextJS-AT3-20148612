"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "../../lib/api";
import listAllTasks from "./listAllTasks";
import DeleteTask from "./deleteTask";
import CreateTask from "./createTask";
import UpdateTask from "./updateTask";
import { normalizeTaskStatus, TASK_STATUS_OPTIONS } from "./taskStatus";

// Inspect a task's due date and return a Bootstrap badge when overdue (or upcoming)
function getDeadlineBadge(task, isDone) {
  const rawDate = task.due_date || task.deadline || task.dueDate;
  if (!rawDate) {
    return null;
  }

  // Extract YYYY-MM-DD so date-only strings compare cleanly against today
  const datePart = String(rawDate).split("T")[0];
  const today = new Date().toISOString().split("T")[0];

  if (!isDone && datePart < today) {
    return {
      label: "Overdue",
      className: "badge rounded-pill text-bg-danger",
    };
  }

  if (!isDone && datePart === today) {
    return {
      label: "Due today",
      className: "badge rounded-pill text-bg-warning text-dark",
    };
  }

  return {
    label: `Due ${datePart}`,
    className: "badge rounded-pill text-bg-light border text-muted",
  };
}

export default function TasksPage() {
  // Store all tasks across projects
  const [tasks, setTasks] = useState([]);
  // Optional lookup map of project ID -> project name/title
  const [projectsById, setProjectsById] = useState({});
  // Track loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);
  // Track which task ID is currently updating its status
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  // Fetch tasks (and projects for nicer project labels) when the page loads
  useEffect(() => {
    async function fetchTasksAndProjects() {
      setLoading(true);
      setError("");

      try {
        const taskList = await listAllTasks();
        setTasks(taskList);

        // Fetch projects separately so task display still works if /projects isn't needed
        try {
          const projRes = await api.get("/projects");
          const projList = Array.isArray(projRes.data)
            ? projRes.data
            : projRes.data?.data || [];
          const map = {};
          for (const proj of projList) {
            map[String(proj.id)] =
              proj.name || proj.title || "Untitled Project";
          }
          setProjectsById(map);
        } catch {
          setProjectsById({});
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load tasks from the API.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchTasksAndProjects();
  }, []);

  const handleTaskCreated = async (message) => {
    setIsCreateFormOpen(false);
    setSuccess(message);

    try {
      setTasks(await listAllTasks());
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Task was created, but the task list could not be refreshed.",
      );
    }
  };

  // Update a task's status via PUT /tasks/{id} using the documented fields.
  const handleStatusChange = async (task, nextStatus) => {
    setUpdatingTaskId(task.id);
    setError("");

    try {
      const projectId = task.project_id || task.project?.id;
      if (!projectId) {
        throw new Error("Cannot update task status without a project ID.");
      }

      const payload = {
        project_id: String(projectId),
        name: task.name ?? task.title ?? "",
        description: task.description ?? "",
        status: nextStatus,
        due_date: task.due_date ?? task.deadline ?? task.dueDate ?? null,
        assigned_to:
          typeof task.assigned_to === "object"
            ? task.assigned_to?.id ?? null
            : task.assigned_to ?? null,
      };

      await api.put(`/tasks/${encodeURIComponent(task.id)}`, payload);

      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? {
                ...item,
                ...payload,
              }
            : item,
        ),
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not update task status.",
      );
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // Group tasks into the three status sections
  const todoTasks = tasks.filter((t) => normalizeTaskStatus(t) === "todo");
  const inProgressTasks = tasks.filter(
    (t) => normalizeTaskStatus(t) === "in_progress",
  );
  const doneTasks = tasks.filter((t) => normalizeTaskStatus(t) === "done");

  const sections = [
    {
      key: "todo",
      title: "To do",
      items: todoTasks,
      badgeClass: "text-bg-secondary",
    },
    {
      key: "in_progress",
      title: "In progress",
      items: inProgressTasks,
      badgeClass: "text-bg-primary",
    },
    {
      key: "done",
      title: "Done",
      items: doneTasks,
      badgeClass: "text-bg-success",
    },
  ];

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
            Tasks
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <header className="pb-3 mb-4 border-bottom">
        <div className="d-flex justify-content-between align-items-center gap-3">
          <div>
            <h1 className="h4 mb-1">Tasks</h1>
            <p className="text-muted small mb-0">
              Every task across your projects.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary text-nowrap"
            onClick={() => {
              setIsCreateFormOpen(true);
              setError("");
              setSuccess("");
            }}
          >
            + New Task
          </button>
        </div>
      </header>

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      {isCreateFormOpen && (
        <CreateTask
          onCreated={handleTaskCreated}
          onCancel={() => setIsCreateFormOpen(false)}
        />
      )}

      {/* Error Alert */}
      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {/* Loading Spinner or 3 Status Sections */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {sections.map((section) => (
            <div key={section.key} className="col-12 col-lg-4">
              <section className="card shadow-sm h-100">
                <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
                  <h2 className="h6 mb-0 fw-semibold">{section.title}</h2>
                  <span className={`badge rounded-pill ${section.badgeClass}`}>
                    {section.items.length}
                  </span>
                </div>

                {section.items.length === 0 ? (
                  <div className="card-body text-muted small">
                    No tasks in {section.title.toLowerCase()}.
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <caption className="visually-hidden">
                        {section.title} tasks
                      </caption>
                      <thead className="visually-hidden">
                        <tr>
                          <th scope="col">Task</th>
                        </tr>
                      </thead>
                      <tbody>
                        {section.items.map((task) => {
                          const projectId = task.project_id || task.project?.id;
                          const projectName =
                            task.project?.name ||
                            task.project?.title ||
                            (projectId
                              ? projectsById[String(projectId)]
                              : null) ||
                            "No project";

                          const titleText =
                            task.title || task.name || "Untitled Task";
                          const currentNormalized = normalizeTaskStatus(task);
                          const deadlineBadge = getDeadlineBadge(
                            task,
                            currentNormalized === "done",
                          );
                          const dueDateText =
                            task.due_date || task.deadline || task.dueDate;

                          return (
                            <tr key={task.id}>
                              <td className="px-3 py-3">
                                <div className="d-flex flex-column gap-2">
                                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                                    <div className="min-w-0">
                                      {projectId ? (
                                        <Link
                                          href={`/projects/${encodeURIComponent(
                                            projectId,
                                          )}`}
                                          className="fw-semibold text-dark text-decoration-none small d-block"
                                        >
                                          {titleText}
                                        </Link>
                                      ) : (
                                        <span className="fw-semibold text-dark small d-block">
                                          {titleText}
                                        </span>
                                      )}
                                      <div className="text-muted small mt-1">
                                        {projectName}
                                        {dueDateText
                                          ? ` · due ${dueDateText}`
                                          : ""}
                                      </div>
                                    </div>
                                    {deadlineBadge && (
                                      <span
                                        className={deadlineBadge.className}
                                      >
                                        {deadlineBadge.label}
                                      </span>
                                    )}
                                  </div>

                                  <div className="d-flex flex-wrap align-items-center gap-2">
                                    <select
                                      aria-label={`Status for ${titleText}`}
                                      className="form-select form-select-sm w-auto"
                                      value={currentNormalized}
                                      disabled={updatingTaskId === task.id}
                                      onChange={(e) =>
                                        handleStatusChange(
                                          task,
                                          e.target.value,
                                        )
                                      }
                                    >
                                      {TASK_STATUS_OPTIONS.map(
                                        ({ value, label }) => (
                                          <option key={value} value={value}>
                                            {label}
                                          </option>
                                        ),
                                      )}
                                    </select>

                                    <Link
                                      href={`/tasks/${encodeURIComponent(
                                        task.id,
                                      )}`}
                                      className="btn btn-outline-secondary btn-sm flex-shrink-0"
                                    >
                                      View
                                    </Link>
                                    <UpdateTask
                                      task={task}
                                      onUpdated={(updatedTask) => {
                                        setTasks((prev) =>
                                          prev.map((item) =>
                                            item.id === updatedTask.id
                                              ? updatedTask
                                              : item,
                                          ),
                                        );
                                      }}
                                    />
                                    <DeleteTask
                                      task={task}
                                      onDeleted={(_, deletedTaskId) => {
                                        setTasks((prev) =>
                                          prev.filter(
                                            (item) =>
                                              item.id !== deletedTaskId,
                                          ),
                                        );
                                      }}
                                      onError={setError}
                                    />
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
