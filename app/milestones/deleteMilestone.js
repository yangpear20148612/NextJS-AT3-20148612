"use client";

import { useState } from "react";
import api from "../../lib/api";

export default function DeleteMilestone({ milestone, onDeleted, onError }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!milestone?.id || deleting) {
      return;
    }

    const title = milestone.title || "this milestone";
    if (!window.confirm(`Delete "${title}"?`)) {
      return;
    }

    setDeleting(true);

    try {
      const response = await api.delete(
        `/milestones/${encodeURIComponent(milestone.id)}`,
      );
      const acceptedMessage =
        response.data?.message || "Milestone delete accepted.";

      if (onDeleted) {
        await onDeleted(acceptedMessage, milestone.id);
      }
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to delete milestone.";
      if (onError) {
        onError(message);
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <button
      type="button"
      aria-label={`Delete ${milestone?.title || "milestone"}`}
      title="Delete milestone"
      className="btn btn-outline-danger btn-sm d-inline-flex align-items-center justify-content-center"
      disabled={deleting}
      onClick={handleDelete}
    >
      {deleting ? (
        <span
          className="spinner-border spinner-border-sm"
          aria-hidden="true"
        />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          fill="currentColor"
          viewBox="0 0 16 16"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z" />
          <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1 0-2H5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1h2.5a1 1 0 0 1 1 1M4 4v9a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4zm2-2a.5.5 0 0 0-.5.5V3h5v-.5A.5.5 0 0 0 10 2zM2.5 3a.5.5 0 0 0 0 1h11a.5.5 0 0 0 0-1z" />
        </svg>
      )}
    </button>
  );
}