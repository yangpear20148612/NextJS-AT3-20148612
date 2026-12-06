"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "../../lib/api";
import ShowMilestone from "./showMilestone";
import { mergeMilestones } from "./milestoneState";

function extractMilestones(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error(
    "The milestones endpoint returned an unexpected response format.",
  );
}

export default function ListAllMilestones({
  refreshKey = 0,
  createdMilestones = [],
}) {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedMilestoneId, setExpandedMilestoneId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadMilestones() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/milestones");
        const allMilestones = extractMilestones(response.data);

        if (active) {
          setMilestones(allMilestones);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load milestones.",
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
  }, [refreshKey]);

  const visibleMilestones = mergeMilestones(milestones, createdMilestones);

  return (
    <>
      {error && (
        <div className="alert alert-warning mb-3" role="alert">
          {error}
        </div>
      )}
      {loading && visibleMilestones.length === 0 ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading milestones...</span>
          </div>
        </div>
      ) : visibleMilestones.length === 0 ? (
        <div className="alert alert-light border text-muted small mb-0">
          No milestones found in this workspace.
        </div>
      ) : (
        <ul className="list-group">
          {visibleMilestones.map((milestone) => (
            <li key={milestone.id} className="list-group-item px-3 py-3">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                <div className="flex-grow-1">
                  <h2 className="h6 mb-1">
                    {milestone.title || "Untitled Milestone"}
                  </h2>
                  {milestone.description && (
                    <p className="text-muted small mb-2">
                      {milestone.description}
                    </p>
                  )}
                  {milestone._optimistic ? (
                    <span className="badge text-bg-info mb-2">Syncing</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 mb-2"
                      aria-expanded={expandedMilestoneId === milestone.id}
                      onClick={() =>
                        setExpandedMilestoneId((currentId) =>
                          currentId === milestone.id ? null : milestone.id,
                        )
                      }
                    >
                      {expandedMilestoneId === milestone.id
                        ? "Hide details"
                        : "View details"}
                    </button>
                  )}
                  <div className="d-flex flex-wrap gap-3">
                    {milestone.project ? (
                      milestone.project.id ? (
                        <Link
                          href={`/projects/${encodeURIComponent(
                            milestone.project.id,
                          )}`}
                          className="small text-decoration-none"
                        >
                          {milestone.project.name ||
                            milestone.project.title ||
                            "View project"}
                        </Link>
                      ) : (
                        <span className="text-muted small">
                          {milestone.project.name || "Project"}
                        </span>
                      )
                    ) : (
                      <span className="text-muted small">
                        No project assigned
                      </span>
                    )}
                    {milestone.workspace?.name && (
                      <span className="text-muted small">
                        {milestone.workspace.name}
                      </span>
                    )}
                  </div>
                  {!milestone._optimistic &&
                    expandedMilestoneId === milestone.id && (
                      <ShowMilestone
                        key={milestone.id}
                        milestoneId={milestone.id}
                      />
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
      )}
    </>
  );
}