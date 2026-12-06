"use client";

import { useState } from "react";
import api from "../../lib/api";

export default function CreateComment({ onCreated, onCancel }) {
  const [commentableType, setCommentableType] = useState("project");
  const [commentableId, setCommentableId] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!commentableId.trim()) {
      setError("Please enter the ID of the project or task.");
      return;
    }

    if (!content.trim()) {
      setError("Please enter comment text.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await api.post("/comments", {
        commentable_id: commentableId.trim(),
        commentable_type: commentableType,
        content: content.trim(),
      });

      if (onCreated) {
        await onCreated(
          response.data?.message || "Comment created accepted.",
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not create comment. Please check the required fields and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="New comment form" className="card mb-3">
      <div className="card-body">
        <h2 className="h5 mb-3">New comment</h2>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <label
                htmlFor="create-comment-type"
                className="form-label small"
              >
                Comment on
              </label>
              <select
                id="create-comment-type"
                className="form-select form-select-sm"
                value={commentableType}
                onChange={(event) => setCommentableType(event.target.value)}
                required
              >
                <option value="project">Project</option>
                <option value="task">Task</option>
              </select>
            </div>

            <div className="col-12 col-md-8">
              <label
                htmlFor="create-commentable-id"
                className="form-label small"
              >
                Project or task ID
              </label>
              <input
                id="create-commentable-id"
                type="text"
                className="form-control form-control-sm"
                value={commentableId}
                onChange={(event) => setCommentableId(event.target.value)}
                required
              />
            </div>

            <div className="col-12">
              <label
                htmlFor="create-comment-content"
                className="form-label small"
              >
                Comment
              </label>
              <textarea
                id="create-comment-content"
                className="form-control"
                rows={3}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="d-flex gap-2 mt-3">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? "Adding..." : "Add comment"}
            </button>
            {onCancel && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={onCancel}
                disabled={submitting}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}