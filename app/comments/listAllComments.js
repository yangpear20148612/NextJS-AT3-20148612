"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";
import DeleteComment from "./deleteComment";
import UpdateComment from "./updateComment";

function extractComments(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error(
    "The comments endpoint returned an unexpected response format.",
  );
}

function getInitials(name) {
  const words = typeof name === "string" ? name.trim().split(/\s+/) : [];
  if (words.length === 0 || !words[0]) {
    return "?";
  }

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export default function ListAllComments({ refreshKey = 0 }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadComments() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/comments");
        const allComments = extractComments(response.data);

        if (active) {
          setComments(allComments);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load workspace comments.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadComments();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (error) {
    return (
      <div className="alert alert-warning mb-0" role="alert">
        {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading comments...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {actionMessage && (
        <div className="alert alert-success py-2 small" role="status">
          {actionMessage}
        </div>
      )}
      {actionError && (
        <div className="alert alert-warning py-2 small" role="alert">
          {actionError}
        </div>
      )}

      {comments.length === 0 ? (
        <div className="alert alert-light border text-muted small mb-0">
          No comments found in this workspace.
        </div>
      ) : (
        <ul className="list-group list-group-flush">
          {comments.map((comment) => {
            const user = comment.user || {};
            const email =
              typeof user.email === "string"
                ? user.email
                : user.email?.address;
            const name = user.name || email || "Unknown user";
            const created = comment.created?.human || comment.created?.string;

            return (
              <li key={comment.id} className="list-group-item px-0 py-3">
                <article className="d-flex align-items-start">
                  <div
                    className="flex-shrink-0 rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center fw-semibold"
                    style={{ width: "50px", height: "50px" }}
                    aria-hidden="true"
                  >
                    {getInitials(name)}
                  </div>

                  <div className="flex-grow-1 ms-3 min-w-0">
                    <div className="d-flex flex-wrap align-items-center mb-1">
                      <h2 className="h6 fw-bold mb-0 me-2">{name}</h2>
                      {created && (
                        <small className="text-muted">{created}</small>
                      )}
                    </div>
                    <p className="mb-1 text-break">
                      {comment.content || "No comment text provided."}
                    </p>
                    {(comment.commentable?.type || comment.workspace?.name) && (
                      <small className="text-muted">
                        {comment.commentable?.type &&
                          `On ${comment.commentable.type}`}
                        {comment.commentable?.type && comment.workspace?.name
                          ? " · "
                          : ""}
                        {comment.workspace?.name}
                      </small>
                    )}
                  </div>

                  <div className="ms-3 flex-shrink-0">
                    <DeleteComment
                      comment={comment}
                      onDeleted={(message, deletedCommentId) => {
                        setComments((currentComments) =>
                          currentComments.filter(
                            (item) => item.id !== deletedCommentId,
                          ),
                        );
                        setActionError("");
                        setActionMessage(message);
                      }}
                      onError={setActionError}
                    />
                  </div>
                </article>
                <div className="mt-2">
                  <UpdateComment
                    comment={comment}
                    onUpdated={(updatedComment) => {
                      setComments((currentComments) =>
                        currentComments.map((item) =>
                          item.id === updatedComment.id ? updatedComment : item,
                        ),
                      );
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}