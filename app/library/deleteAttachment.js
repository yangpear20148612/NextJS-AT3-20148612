"use client";

import { useState } from "react";
import api from "../../lib/api";

export default function DeleteAttachment({
  attachment,
  onDeleted,
  onError,
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!attachment?.id || attachment._optimistic || deleting) {
      return;
    }

    const name =
      attachment.file_name ||
      attachment.name ||
      attachment.title ||
      "this attachment";
    if (!window.confirm(`Delete "${name}"?`)) {
      return;
    }

    setDeleting(true);

    try {
      const response = await api.delete(
        `/attachments/${encodeURIComponent(attachment.id)}`,
      );
      const acceptedMessage =
        response.data?.message || "Attachment delete accepted.";

      await onDeleted?.(acceptedMessage, attachment.id);
    } catch (err) {
      onError?.(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete the attachment.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <button
      type="button"
      aria-label={`Delete ${attachment?.name || "attachment"}`}
      className="btn btn-outline-danger btn-sm"
      disabled={deleting || attachment?._optimistic}
      onClick={handleDelete}
    >
      {deleting ? "Deleting..." : "Delete"}
    </button>
  );
}