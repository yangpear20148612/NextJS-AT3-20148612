"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";
import UpdateComment from "./updateComment";

function extractComments(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  throw new Error(
    "The project comments endpoint returned an unexpected response format.",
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

export function CommentList({
  entityId,
  entityType,
  entityLabel,
  refreshKey = 0,
}) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadComments() {
      if (!entityId) {
        setError(`A ${entityLabel} ID is required to load comments.`);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/comments/${entityType}/${encodeURIComponent(entityId)}`,
        );
        const entityComments = extractComments(response.data);

        if (active) {
          setComments(entityComments);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              `Could not load comments for this ${entityLabel}.`,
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
  }, [entityId, entityLabel, entityType, refreshKey]);

  if (error) {
    return (
      <div className="alert alert-warning small mb-0" role="alert">
        {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-4">
        <div
          className="spinner-border spinner-border-sm text-primary"
          role="status"
        >
          <span className="visually-hidden">
            Loading {entityLabel} comments...
          </span>
        </div>
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <p className="text-muted small mb-0">
        No comments found for this {entityLabel}.
      </p>
    );
  }

  return (
    <ul className="list-group list-group-flush">
      {comments.map((comment) => {
        const user = comment.user || {};
        const email =
          typeof user.email === "string" ? user.email : user.email?.address;
        const name = user.name || email || "Unknown user";
        const created = comment.created?.human || comment.created?.string;

        return (
          <li key={comment.id} className="list-group-item px-0 py-3">
            <article className="d-flex">
              <div
                className="flex-shrink-0 rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center fw-semibold"
                style={{ width: "40px", height: "40px" }}
                aria-hidden="true"
              >
                {getInitials(name)}
              </div>
              <div className="flex-grow-1 ms-3 min-w-0">
                <div className="d-flex flex-wrap align-items-center mb-1">
                  <h4 className="h6 fw-bold mb-0 me-2">{name}</h4>
                  {created && <small className="text-muted">{created}</small>}
                </div>
                <p className="small mb-0 text-break">
                  {comment.content || "No comment text provided."}
                </p>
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
  );
}

export default function ListProjectComments({ projectId, refreshKey = 0 }) {
  return (
    <CommentList
      entityId={projectId}
      entityType="projects"
      entityLabel="project"
      refreshKey={refreshKey}
    />
  );
}