"use client";

import { useState } from "react";
import api from "../../lib/api";

export default function DeleteTask({ task, onDeleted, onError }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!task?.id || deleting) {
      return;
    }

    const taskName = task.name || task.title || "this task";
    if (!window.confirm(`Delete "${taskName}"?`)) {
      return;
    }

    setDeleting(true);

    try {
      const response = await api.delete(
        `/tasks/${encodeURIComponent(task.id)}`,
      );
      const acceptedMessage = response.data?.message || "Task delete accepted.";

      if (onDeleted) {
        await onDeleted(acceptedMessage, task.id);
      }
    } catch (err) {
      const message = err.response?.data?.message || "Failed to delete task.";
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
      aria-label={`Delete ${task?.name || task?.title || "task"}`}
      className="btn btn-outline-danger btn-sm flex-shrink-0"
      disabled={deleting}
      onClick={handleDelete}
    >
      {deleting ? "Deleting..." : "Delete"}
    </button>
  );
}