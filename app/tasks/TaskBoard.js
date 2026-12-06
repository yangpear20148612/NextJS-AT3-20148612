"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import api from "../../lib/api";
import listAllTasks from "./listAllTasks";
import DeleteTask from "./deleteTask";
import CreateTask from "./createTask";
import UpdateTask from "./updateTask";
import { normalizeTaskStatus, TASK_STATUS_OPTIONS } from "./taskStatus";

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

function getTaskProjectId(task) {
  const projectId = task.project_id || task.project?.id;
  return projectId ? String(projectId) : "";
}

function getTaskAssigneeId(task) {
  const assignedTo = task.assigned_to;
  if (assignedTo && typeof assignedTo === "object") {
    return assignedTo.id ? String(assignedTo.id) : "";
  }
  return assignedTo ? String(assignedTo) : "";
}

function getAssigneeLabel(assignee, id) {
  const email =
    typeof assignee?.email === "string"
      ? assignee.email
      : assignee?.email?.address;
  return assignee?.name || email || id;
}

function sameTaskData(left, right) {
  const leftDueDate = left.due_date || left.deadline || left.dueDate || "";
  const rightDueDate = right.due_date || right.deadline || right.dueDate || "";

  return (
    getTaskProjectId(left) === getTaskProjectId(right) &&
    String(left.name || left.title || "") ===
      String(right.name || right.title || "") &&
    String(left.description || "") === String(right.description || "") &&
    normalizeTaskStatus(left) === normalizeTaskStatus(right) &&
    String(leftDueDate).slice(0, 10) === String(rightDueDate).slice(0, 10) &&
    getTaskAssigneeId(left) === getTaskAssigneeId(right)
  );
}

function mergeFetchedTasks(serverTasks, currentTasks) {
  const pendingTasks = currentTasks.filter((task) => task._localCreated);
  const retainedTasks = pendingTasks.filter((pendingTask) => {
    if (
      !pendingTask._optimistic &&
      serverTasks.some(
        (task) => String(task.id) === String(pendingTask.id),
      )
    ) {
      return false;
    }

    if (!pendingTask._optimistic) {
      return true;
    }

    const matchingServerCount = serverTasks.filter((task) =>
      sameTaskData(task, pendingTask),
    ).length;
    return matchingServerCount <= pendingTask._existingMatches;
  });

  return [...retainedTasks, ...serverTasks];
}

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
  const [projects, setProjects] = useState([]);
  const [projectsById, setProjectsById] = useState({});
  const [assignees, setAssignees] = useState([]);
  const [filterError, setFilterError] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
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
        setTasks((currentTasks) => mergeFetchedTasks(taskList, currentTasks));

        const optionErrors = [];
        let projectList = [];
        try {
          const projRes = await api.get("/projects");
          projectList = extractList(projRes.data, "projects");
        } catch {
          optionErrors.push(
            "Could not load all projects; showing projects referenced by these tasks.",
          );
        }

        const projectsById = new Map();
        for (const project of projectList) {
          if (project?.id) {
            const id = String(project.id);
            projectsById.set(id, {
              id,
              name: project.name || project.title || "Untitled Project",
            });
          }
        }
        for (const task of taskList) {
          const projectId = getTaskProjectId(task);
          if (projectId && !projectsById.has(projectId)) {
            projectsById.set(projectId, {
              id: projectId,
              name:
                task.project?.name ||
                task.project?.title ||
                projectId,
            });
          }
        }
        const projectOptions = Array.from(projectsById.values()).sort(
          (left, right) => left.name.localeCompare(right.name),
        );
        setProjects(projectOptions);
        setProjectsById(
          projectOptions.reduce((lookup, project) => {
            lookup[project.id] = project.name;
            return lookup;
          }, {}),
        );

        let userList = [];
        try {
          const userRes = await api.get("/users");
          userList = extractList(userRes.data, "users");
        } catch {
          try {
            const peopleRes = await api.get("/people");
            userList = extractList(peopleRes.data, "people");
          } catch {
            optionErrors.push(
              "Could not load all assignees; showing assignees referenced by these tasks.",
            );
          }
        }

        const assigneesById = new Map();
        for (const user of userList) {
          if (user?.id) {
            const id = String(user.id);
            assigneesById.set(id, {
              id,
              name: getAssigneeLabel(user, id),
            });
          }
        }
        for (const task of taskList) {
          const id = getTaskAssigneeId(task);
          if (id && !assigneesById.has(id)) {
            const assignedTo = task.assigned_to;
            assigneesById.set(id, {
              id,
              name:
                assignedTo && typeof assignedTo === "object"
                  ? getAssigneeLabel(assignedTo, id)
                  : id,
            });
          }
        }
        setAssignees(
          Array.from(assigneesById.values()).sort((left, right) =>
            left.name.localeCompare(right.name),
          ),
        );
        setFilterError(optionErrors.join(" "));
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

  const handleTaskCreated = async (message, createdTask) => {
    setIsCreateFormOpen(false);
    setSuccess(message);

    const taskData = createdTask || {};
    const hasServerId = Boolean(taskData.id);
    const localTask = {
      ...taskData,
      id: hasServerId ? String(taskData.id) : `pending-${Date.now()}`,
      _optimistic: !hasServerId,
      _localCreated: true,
      _existingMatches: tasks.filter((task) =>
        sameTaskData(task, taskData),
      ).length,
    };

    setTasks((currentTasks) => [localTask, ...currentTasks]);

    try {
      const refreshedTasks = await listAllTasks();
      setTasks((currentTasks) =>
        mergeFetchedTasks(refreshedTasks, currentTasks),
      );
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Task was created and is shown locally, but the task list could not be refreshed.",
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

  const filteredTasks = tasks.filter((task) => {
    if (projectFilter && getTaskProjectId(task) !== projectFilter) {
      return false;
    }

    if (assigneeFilter && getTaskAssigneeId(task) !== assigneeFilter) {
      return false;
    }

    return !statusFilter || normalizeTaskStatus(task) === statusFilter;
  });

  // Group filtered tasks into the three status sections
  const todoTasks = filteredTasks.filter(
    (task) => normalizeTaskStatus(task) === "todo",
  );
  const inProgressTasks = filteredTasks.filter(
    (t) => normalizeTaskStatus(t) === "in_progress",
  );
  const doneTasks = filteredTasks.filter(
    (task) => normalizeTaskStatus(task) === "done",
  );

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
            disabled={loading}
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

      {filterError && (
        <div className="alert alert-warning small" role="alert">
          {filterError}
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-4">
          <label
            htmlFor="task-project-filter"
            className="form-label fw-medium small"
          >
            Project
          </label>
          <select
            id="task-project-filter"
            className="form-select"
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
            disabled={loading}
          >
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-sm-4">
          <label
            htmlFor="task-assignee-filter"
            className="form-label fw-medium small"
          >
            Assignee
          </label>
          <select
            id="task-assignee-filter"
            className="form-select"
            value={assigneeFilter}
            onChange={(event) => setAssigneeFilter(event.target.value)}
            disabled={loading}
          >
            <option value="">Everyone</option>
            {assignees.map((assignee) => (
              <option key={assignee.id} value={assignee.id}>
                {assignee.name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-sm-4">
          <label
            htmlFor="task-status-filter"
            className="form-label fw-medium small"
          >
            Status
          </label>
          <select
            id="task-status-filter"
            className="form-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            disabled={loading}
          >
            <option value="">All statuses</option>
            {TASK_STATUS_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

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
            <div key={section.key} className="col-12">
              <section className="card shadow-sm h-100">
                <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
                  <h2 className="h6 mb-0 fw-semibold">{section.title}</h2>
                  <span className={`badge rounded-pill ${section.badgeClass}`}>
                    {section.items.length}
                  </span>
                </div>

                {section.items.length === 0 ? (
                  <div className="card-body text-muted small">
                    {projectFilter || assigneeFilter || statusFilter
                      ? "No tasks match the selected filters."
                      : `No tasks in ${section.title.toLowerCase()}.`}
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
                          const isOptimistic = Boolean(task._optimistic);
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
                                    {isOptimistic && (
                                      <span className="badge text-bg-info">
                                        Syncing
                                      </span>
                                    )}
                                  </div>

                                  <div className="d-flex flex-wrap align-items-center gap-2">
                                    <select
                                      aria-label={`Status for ${titleText}`}
                                      className="form-select form-select-sm w-auto"
                                      value={currentNormalized}
                                      disabled={
                                        isOptimistic ||
                                        updatingTaskId === task.id
                                      }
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

                                    {!isOptimistic && (
                                      <>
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
                                      </>
                                    )}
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
