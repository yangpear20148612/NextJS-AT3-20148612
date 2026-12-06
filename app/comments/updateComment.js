"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";

export default function UpdateComment({ comment, onUpdated }) {
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(comment?.content || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setContent(comment?.content || "");
  }, [comment?.content]);

  const handleSave = async () => {
    if (!comment?.id) {
      setError("Cannot update a comment without its ID.");
      return;
    }

    const commentableId = comment.commentable?.id;
    const commentableType = String(comment.commentable?.type || "").toLowerCase();
    if (!commentableId || !["project", "task"].includes(commentableType)) {
      setError("This comment is missing a valid project or task association.");
      return;
    }

    if (!content.trim()) {
      setError("Comment text cannot be empty.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const payload = {
        commentable_id: commentableId,
        commentable_type: commentableType,
        content: content.trim(),
      };
      const response = await api.put(
        `/comments/${encodeURIComponent(comment.id)}`,
        payload,
      );
      const updatedComment = { ...comment, content: payload.content };
      const acceptedMessage =
        response.data?.message || "Comment update accepted.";

      onUpdated?.(updatedComment, acceptedMessage);
      setMessage(acceptedMessage);
      setIsEditing(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not update comment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setContent(comment?.content || "");
    setError("");
    setIsEditing(false);
  };

  return (
    <div>
      {isEditing ? (
        <div>
          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              {error}
            </div>
          )}
          <label
            className="visually-hidden"
            htmlFor={`update-comment-content-${comment.id}`}
          >
            Edit comment
          </label>
          <textarea
            id={`update-comment-content-${comment.id}`}
            className="form-control form-control-sm"
            rows={3}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            disabled={submitting}
          />
          <div className="d-flex gap-2 mt-2">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Save comment"}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={handleCancel}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm d-inline-flex align-items-center justify-content-center"
          aria-label="Edit comment"
          title="Edit comment"
          onClick={() => {
            setMessage("");
            setError("");
            setIsEditing(true);
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M12.146.854a.5.5 0 0 1 .708 0l2.292 2.292a.5.5 0 0 1 0 .708l-9.5 9.5a.5.5 0 0 1-.233.131l-4 1a.5.5 0 0 1-.606-.606l1-4a.5.5 0 0 1 .131-.233zM11.5 2.207 3.121 10.586l-.646 2.586 2.586-.646 8.379-8.379z" />
          </svg>
        </button>
      )}
      {message && !isEditing && (
        <small className="d-block text-success mt-1" role="status">
          {message}
        </small>
      )}
    </div>
  );
}