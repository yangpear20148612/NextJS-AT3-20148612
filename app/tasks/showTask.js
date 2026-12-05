"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "../../lib/api";

function extractTask(payload) {
  const task = payload?.data ?? payload;
  if (!task || typeof task !== "object" || Array.isArray(task)) {
    throw new Error("The task endpoint returned an unexpected response format.");
  }
  return task;
}

function getAssigneeLabel(assignedTo) {
  if (typeof assignedTo === "string") {
    return assignedTo;
  }

  if (!assignedTo || typeof assignedTo !== "object") {
    return "Unassigned";
  }

  const email =
    typeof assignedTo.email === "string"
      ? assignedTo.email
      : assignedTo.email?.address;
  return assignedTo.name || email || assignedTo.id || "Unassigned";
}

export default function ShowTask({ taskId }) {
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTask() {
      if (!taskId) {
        setError("A task ID is required.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/tasks/${encodeURIComponent(taskId)}`,
        );
        const loadedTask = extractTask(response.data);
        if (active) {
          setTask(loadedTask);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load task details.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTask();

    return () => {
      active = false;
    };
  }, [taskId]);

  const title = task?.name || task?.title || "Task details";
  const projectId = task?.project_id || task?.project?.id;
  const projectName = task?.project?.name || task?.project?.title || projectId;
  const created = task?.created?.human || task?.created?.string;

  return (
    <div className="container-fluid py-3">
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/" className="text-decoration-none">
              Dashboard
            </Link>
          </li>
          <li className="breadcrumb-item">
            <Link href="/tasks" className="text-decoration-none">
              Tasks
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {loading ? "Loading..." : title}
          </li>
        </ol>
      </nav>

      <header className="d-flex justify-content-between align-items-center gap-3 pb-3 mb-4 border-bottom">
        <h1 className="h4 mb-0">{loading ? "Loading task..." : title}</h1>
        <Link href="/tasks" className="btn btn-outline-secondary btn-sm">
          Back to tasks
        </Link>
      </header>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading task...</span>
          </div>
        </div>
      ) : (
        task && (
          <section className="card shadow-sm">
            <div className="card-body">
              <dl className="row mb-0">
                <dt className="col-sm-3">Description</dt>
                <dd className="col-sm-9">
                  {task.description || "No description provided."}
                </dd>

                <dt className="col-sm-3">Status</dt>
                <dd className="col-sm-9">
                  {task.status
                    ? String(task.status).replace(/_/g, " ")
                    : "Not specified"}
                </dd>

                <dt className="col-sm-3">Due date</dt>
                <dd className="col-sm-9">{task.due_date || "No due date"}</dd>

                <dt className="col-sm-3">Project</dt>
                <dd className="col-sm-9">
                  {projectId ? (
                    <Link href={`/projects/${encodeURIComponent(projectId)}`}>
                      {projectName}
                    </Link>
                  ) : (
                    "No project"
                  )}
                </dd>

                <dt className="col-sm-3">Assigned to</dt>
                <dd className="col-sm-9">
                  {getAssigneeLabel(task.assigned_to)}
                </dd>

                {created && (
                  <>
                    <dt className="col-sm-3">Created</dt>
                    <dd className="col-sm-9">{created}</dd>
                  </>
                )}
              </dl>
            </div>
          </section>
        )
      )}
    </div>
  );
}