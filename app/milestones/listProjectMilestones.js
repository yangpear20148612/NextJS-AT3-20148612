"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";

function extractMilestones(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }


  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error(
    "The project milestones endpoint returned an unexpected response format.",
  );
}

export default function ListProjectMilestones({ projectId }) {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMilestones() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/milestones/projects/${encodeURIComponent(projectId)}`,
        );
        const projectMilestones = extractMilestones(response.data);

        if (active) {
          setMilestones(projectMilestones);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load milestones for this project.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMilestones();

    return () => {
      active = false;
    };
  }, [projectId]);

  if (error) {
    return (
      <div className="alert alert-warning small mb-0" role="alert">
        {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-3">
        <div
          className="spinner-border spinner-border-sm text-primary"
          role="status"
        >
          <span className="visually-hidden">Loading project milestones...</span>
        </div>
      </div>
    );
  }

  if (milestones.length === 0) {
    return (
      <p className="text-muted small mb-0">
        No milestones found for this project.
      </p>
    );
  }

  return (
    <ul className="list-group list-group-flush">
      {milestones.map((milestone) => (
        <li key={milestone.id} className="list-group-item px-0 py-3">
          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
            <div>
              <h4 className="h6 mb-1">
                {milestone.title || "Untitled Milestone"}
              </h4>
              {milestone.description && (
                <p className="text-muted small mb-0">
                  {milestone.description}
                </p>
              )}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              {milestone.due_date && (
                <span className="text-muted small">
                  Due {milestone.due_date}
                </span>
              )}
              {milestone.completed_at && (
                <span className="badge text-bg-success">Completed</span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}