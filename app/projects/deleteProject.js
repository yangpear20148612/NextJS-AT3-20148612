"use client";

import { useState } from "react";
import api from "../../lib/api";

// Trash icon for the delete action button
function DeleteIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 448 512"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M136.7 5.9L128 32 32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0-8.7-26.1C306.9-7.2 294.7-16 280.9-16L167.1-16c-13.8 0-26 8.8-30.4 21.9zM416 144L32 144 53.1 467.1C54.7 492.4 75.7 512 101 512L347 512c25.3 0 46.3-19.6 47.9-44.9L416 144z" />
    </svg>
  );
}

export default function DeleteProject({ project, onDeleted, onError }) {
  // Track whether this project's DELETE request is currently in flight
  const [deleting, setDeleting] = useState(false);

  // Send DELETE /projects/:project_id and pass back the 202 acceptance message
  const handleDelete = async () => {
    if (!project?.id || deleting) return;

    const label = project.name || project.title || "this project";
    if (!window.confirm(`Delete "${label}"?`)) {
      return;
    }

    setDeleting(true);

    try {
      // Matches Postman: DELETE {{base_url}}/projects/:project_id
      const res = await api.delete(`/projects/${project.id}`);
      const acceptedMessage = res.data?.message || "Project delete accepted.";

      if (onDeleted) {
        await onDeleted(acceptedMessage, project.id);
      }
    } catch (err) {
      const message =
        err.response?.data?.message || "Failed to delete project.";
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
      aria-label="Delete project"
      title="Delete project"
      className="btn btn-outline-danger btn-sm flex-shrink-0"
      disabled={deleting}
      onClick={handleDelete}
    >
      {deleting ? "…" : <DeleteIcon />}
    </button>
  );
}
