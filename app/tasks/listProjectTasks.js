"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "../../lib/api";
import DeleteTask from "./deleteTask";
import UpdateTask from "./updateTask";

function extractTasks(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error(
    "The project tasks endpoint returned an unexpected response format.",
  );
}

export default function ListProjectTasks({ projectId }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/tasks/projects/${encodeURIComponent(projectId)}`,
        );
        const projectTasks = extractTasks(response.data);

        if (active) {
          setTasks(projectTasks);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load tasks for this project.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      active = false;
    };
  }, [projectId]);

  return (
    <section className="card shadow-sm">
      <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
        <h2 className="h6 mb-0 fw-semibold">Tasks</h2>
        {!loading && !error && (
          <span className="badge rounded-pill text-bg-secondary">
            {tasks.length}
          </span>
        )}
      </div>

      {error ? (
        <div className="card-body">
          <div className="alert alert-warning mb-0" role="alert">
            {error}
          </div>
        </div>
      ) : loading ? (
        <div className="text-center py-4">
          <div
            className="spinner-border spinner-border-sm text-primary"
            role="status"
          >
            <span className="visually-hidden">Loading project tasks...</span>
          </div>
        </div>
      ) : tasks.length === 0 ? (
        <div className="card-body text-muted small">
          No tasks found for this project.
        </div>
      ) : (
        <ul className="list-group list-group-flush">
          {tasks.map((task) => (
            <li key={task.id} className="list-group-item px-3 py-3">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                <div>
                  <h3 className="h6 mb-1">
                    <Link
                      href={`/tasks/${encodeURIComponent(task.id)}`}
                      className="text-dark text-decoration-none"
                    >
                      {task.name || task.title || "Untitled Task"}
                    </Link>
                  </h3>
                  {task.description && (
                    <p className="text-muted small mb-0">{task.description}</p>
                  )}
                  {task.assigned_to?.name && (
                    <p className="text-muted small mt-1 mb-0">
                      Assigned to {task.assigned_to.name}
                    </p>
                  )}
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  {task.status && (
                    <span className="badge text-bg-light border text-dark">
                      {task.status.replace(/_/g, " ")}
                    </span>
                  )}
                  {task.due_date && (
                    <span className="text-muted small">
                      Due {task.due_date}
                    </span>
                  )}
                  <UpdateTask
                    task={task}
                    onUpdated={(updatedTask) => {
                      if (String(updatedTask.project_id) !== String(projectId)) {
                        setTasks((previousTasks) =>
                          previousTasks.filter(
                            (item) => item.id !== updatedTask.id,
                          ),
                        );
                        return;
                      }

                      setTasks((previousTasks) =>
                        previousTasks.map((item) =>
                          item.id === updatedTask.id ? updatedTask : item,
                        ),
                      );
                    }}
                  />
                  <DeleteTask
                    task={task}
                    onDeleted={(_, deletedTaskId) => {
                      setTasks((previousTasks) =>
                        previousTasks.filter(
                          (item) => item.id !== deletedTaskId,
                        ),
                      );
                    }}
                    onError={setError}
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}