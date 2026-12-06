"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "../../lib/api";

function extractMilestone(payload) {
  const milestone = payload?.data ?? payload;
  if (!milestone || typeof milestone !== "object" || Array.isArray(milestone)) {
    throw new Error(
      "The milestone endpoint returned an unexpected response format.",
    );
  }
  return milestone;
}

export default function ShowMilestone({ milestoneId }) {
  const [milestone, setMilestone] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMilestone() {
      if (!milestoneId) {
        setError("A milestone ID is required.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/milestones/${encodeURIComponent(milestoneId)}`,
        );
        const loadedMilestone = extractMilestone(response.data);

        if (active) {
          setMilestone(loadedMilestone);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load milestone details.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMilestone();

    return () => {
      active = false;
    };
  }, [milestoneId]);

  const projectId = milestone?.project?.id;

  return (
    <section
      className="border rounded bg-light p-3 mt-3"
      aria-label="Milestone details"
    >
      {error ? (
        <div className="alert alert-warning small mb-0" role="alert">
          {error}
        </div>
      ) : loading ? (
        <div className="text-center py-2">
          <div
            className="spinner-border spinner-border-sm text-primary"
            role="status"
          >
            <span className="visually-hidden">Loading milestone details...</span>
          </div>
        </div>
      ) : (
        <dl className="row small mb-0">
          <dt className="col-sm-3">Title</dt>
          <dd className="col-sm-9">
            {milestone.title || "Untitled Milestone"}
          </dd>

          <dt className="col-sm-3">Description</dt>
          <dd className="col-sm-9">
            {milestone.description || "No description provided."}
          </dd>

          <dt className="col-sm-3">Due date</dt>
          <dd className="col-sm-9">{milestone.due_date || "No due date"}</dd>

          <dt className="col-sm-3">Completed</dt>
          <dd className="col-sm-9">
            {milestone.completed_at || "Not completed"}
          </dd>

          <dt className="col-sm-3">Project</dt>
          <dd className="col-sm-9">
            {projectId ? (
              <Link href={`/projects/${encodeURIComponent(projectId)}`}>
                {milestone.project.name ||
                  milestone.project.title ||
                  projectId}
              </Link>
            ) : (
              "No project assigned"
            )}
          </dd>

          <dt className="col-sm-3">Workspace</dt>
          <dd className="col-sm-9">
            {milestone.workspace?.name || "Workspace not specified"}
            {milestone.workspace?.identifier && (
              <span className="text-muted">
                {" "}
                ({milestone.workspace.identifier})
              </span>
            )}
          </dd>
        </dl>
      )}
    </section>
  );
}