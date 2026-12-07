"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";
import CreateMilestone from "./createMilestone";
import DeleteMilestone from "./deleteMilestone";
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
    "The project milestones endpoint returned an unexpected response format.",
  );
}

export default function ListProjectMilestones({ projectId, workspaceId = "" }) {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [expandedMilestoneId, setExpandedMilestoneId] = useState(null);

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
          setMilestones((currentMilestones) =>
            mergeMilestones(projectMilestones, currentMilestones),
          );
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
  }, [projectId, refreshKey]);

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h3 className="h6 fw-semibold mb-0">Milestones</h3>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={() => {
            setShowCreateForm((isVisible) => !isVisible);
            setMessage("");
          }}
        >
          {showCreateForm ? "Cancel" : "Add milestone"}
        </button>
      </div>

      {message && (
        <div className="alert alert-success py-2 small" role="status">
          {message}
        </div>
      )}

      {actionError && (
        <div className="alert alert-warning py-2 small" role="alert">
          {actionError}
        </div>
      )}

      {showCreateForm && (
        <CreateMilestone
          projectId={projectId}
          workspaceId={workspaceId}
          onCancel={() => setShowCreateForm(false)}
          onCreated={(acceptedMessage, createdMilestone) => {
            setActionError("");
            setMessage(acceptedMessage);
            setShowCreateForm(false);
            setMilestones((currentMilestones) => [
              createdMilestone,
              ...currentMilestones.filter(
                (milestone) => milestone.id !== createdMilestone.id,
              ),
            ]);
            setRefreshKey((key) => key + 1);
          }}
        />
      )}

      {error && (
        <div className="alert alert-warning small mb-0" role="alert">
          {error}
        </div>
      )}
      {loading && milestones.length === 0 ? (
        <div className="text-center py-3">
          <div
            className="spinner-border spinner-border-sm text-primary"
            role="status"
          >
            <span className="visually-hidden">
              Loading project milestones...
            </span>
          </div>
        </div>
      ) : milestones.length === 0 ? (
        <p className="text-muted small mb-0">
          No milestones found for this project.
        </p>
      ) : (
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
                  {milestone._optimistic ? (
                    <span className="badge text-bg-info mt-1">Syncing</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 mt-1"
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
                  {!milestone._optimistic && (
                    <DeleteMilestone
                      milestone={milestone}
                      onDeleted={(acceptedMessage, deletedId) => {
                        setMilestones((currentMilestones) =>
                          currentMilestones.filter(
                            (item) => item.id !== deletedId,
                          ),
                        );
                        setActionError("");
                        setMessage(acceptedMessage);
                      }}
                      onError={setActionError}
                    />
                  )}
                </div>
              </div>
              {!milestone._optimistic &&
                expandedMilestoneId === milestone.id && (
                  <ShowMilestone
                    key={milestone.id}
                    milestoneId={milestone.id}
                  />
                )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}