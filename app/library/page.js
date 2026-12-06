"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import CreateAttachment from "./createAttachment";
import DeleteAttachment from "./deleteAttachment";
import ShowAttachment from "./showAttachment";
import UpdateAttachment from "./updateAttachment";
import listAllAttachments from "./listAllAttachments";

function getAttachmentProjectId(attachment) {
  return String(attachment.project_id || attachment.project?.id || "");
}

function getAttachmentAssigneeId(attachment) {
  const assignedTo = attachment.assigned_to;
  return assignedTo && typeof assignedTo === "object"
    ? String(assignedTo.id || "")
    : String(assignedTo || "");
}

function sameAttachmentData(left, right) {
  return (
    getAttachmentProjectId(left) === getAttachmentProjectId(right) &&
    String(left.name || left.title || left.file_name || "") ===
      String(right.name || right.title || right.file_name || "") &&
    String(left.description || "") === String(right.description || "") &&
    String(left.status || "") === String(right.status || "") &&
    String(left.due_date || "").slice(0, 10) ===
      String(right.due_date || "").slice(0, 10) &&
    getAttachmentAssigneeId(left) === getAttachmentAssigneeId(right)
  );
}

function mergeFetchedAttachments(serverAttachments, currentAttachments) {
  const localAttachments = currentAttachments.filter(
    (attachment) => attachment._localCreated,
  );
  const retainedLocalAttachments = localAttachments.filter(
    (localAttachment) => {
      if (
        !localAttachment._optimistic &&
        serverAttachments.some(
          (attachment) =>
            String(attachment.id) === String(localAttachment.id),
        )
      ) {
        return false;
      }

      if (!localAttachment._optimistic) {
        return true;
      }

      const matchingServerCount = serverAttachments.filter((attachment) =>
        sameAttachmentData(attachment, localAttachment),
      ).length;
      return matchingServerCount <= localAttachment._existingMatches;
    },
  );

  return [...retainedLocalAttachments, ...serverAttachments];
}

export default function LibraryPage() {
  const [attachments, setAttachments] = useState([]);
  const [isCreatingAttachment, setIsCreatingAttachment] = useState(false);
  const [success, setSuccess] = useState("");
  // Track initial loading state and API errors
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch library items when the page loads
  useEffect(() => {
    let active = true;

    async function fetchLibrary() {
      setLoading(true);
      setError("");

      try {
        const attachmentList = await listAllAttachments();
        if (active) {
          setAttachments((currentAttachments) =>
            mergeFetchedAttachments(attachmentList, currentAttachments),
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Failed to load attachments from the API.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchLibrary();

    return () => {
      active = false;
    };
  }, []);

  const handleAttachmentCreated = async (message, createdAttachment) => {
    const hasServerId = Boolean(createdAttachment.id);
    const newAttachment = {
      ...createdAttachment,
      id: createdAttachment.id || `pending-${Date.now()}`,
      _optimistic: !hasServerId,
      _localCreated: true,
      _existingMatches: attachments.filter((attachment) =>
        sameAttachmentData(attachment, createdAttachment),
      ).length,
      created_at: createdAttachment.created_at || new Date().toISOString(),
    };

    setAttachments((currentAttachments) => [
      newAttachment,
      ...currentAttachments,
    ]);
    setSuccess(message);
    setError("");
    setIsCreatingAttachment(false);

    try {
      const refreshedAttachments = await listAllAttachments();
      setAttachments((currentAttachments) =>
        mergeFetchedAttachments(refreshedAttachments, currentAttachments),
      );
    } catch (refreshError) {
      setError(
        refreshError.response?.data?.message ||
          "The attachment was created and is shown here, but the list could not be refreshed.",
      );
    }
  };

  const handleAttachmentDeleted = (message, attachmentId) => {
    setAttachments((currentAttachments) =>
      currentAttachments.filter(
        (attachment) => String(attachment.id) !== String(attachmentId),
      ),
    );
    setError("");
    setSuccess(message);
  };

  const handleAttachmentUpdated = (message, updatedAttachment) => {
    setAttachments((currentAttachments) =>
      currentAttachments.map((attachment) =>
        String(attachment.id) === String(updatedAttachment.id)
          ? updatedAttachment
          : attachment,
      ),
    );
    setError("");
    setSuccess(message);
  };

  return (
    <div className="container-fluid py-3">
      {/* Breadcrumb navigation back to Dashboard */}
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/" className="text-decoration-none">
              Dashboard
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Library
          </li>
        </ol>
      </nav>

      {/* Page header */}
      <header className="d-flex flex-wrap justify-content-between align-items-center gap-3 pb-3 mb-4 border-bottom">
        <div>
          <h1 className="h4 mb-1">Library</h1>
          <p className="text-muted small mb-0">
            Shared files and attachments across your workspace.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={loading}
          onClick={() => {
            setIsCreatingAttachment((isOpen) => !isOpen);
            setSuccess("");
          }}
        >
          {isCreatingAttachment ? "Close form" : "+ New attachment"}
        </button>
      </header>

      {success && (
        <div className="alert alert-success py-2 small" role="status">
          {success}
        </div>
      )}

      {isCreatingAttachment && (
        <CreateAttachment
          onCreated={handleAttachmentCreated}
          onCancel={() => setIsCreatingAttachment(false)}
        />
      )}

      {/* Error banner if the API request fails */}
      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {/* Attachment list */}
      <div className="library-list-section">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : attachments.length === 0 ? (
          <div className="alert alert-light border text-muted small">
            No attachments found in this workspace.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle bg-white border">
              <thead className="table-light">
                <tr>
                  <th scope="col">Attachment</th>
                  <th scope="col">Type / status</th>
                  <th scope="col">Added</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {attachments.map((item, index) => {
                  const title =
                    item.file_name ||
                    item.name ||
                    item.title ||
                    item.filename ||
                    "Untitled attachment";
                  const description = item.description || item.summary || "";
                  const typeOrStatus = String(
                    item.mime_type ||
                      item.type ||
                      item.category ||
                      item.extension ||
                      item.status ||
                      "—",
                  );
                  const added =
                    item.created?.human ||
                    item.created?.string ||
                    (typeof item.created === "string"
                      ? item.created
                      : null) ||
                    item.created_at ||
                    item.updated_at;
                  return (
                    <tr key={item.id ?? index}>
                      <td>
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span className="fw-semibold">{title}</span>
                          {item._optimistic && (
                            <span className="badge text-bg-info">Just added</span>
                          )}
                        </div>
                        {description && (
                          <div
                            className="text-muted small text-truncate"
                            style={{ maxWidth: "32rem" }}
                          >
                            {description}
                          </div>
                        )}
                      </td>
                      <td>
                        {item.status ? (
                          <span className="badge text-bg-light border text-dark">
                            {typeOrStatus.replace(/_/g, " ")}
                          </span>
                        ) : (
                          <span className="text-muted small">
                            {typeOrStatus}
                          </span>
                        )}
                      </td>
                      <td className="text-muted small">
                        {item._optimistic
                          ? "Just now"
                          : added
                            ? String(added).split("T")[0]
                            : "—"}
                      </td>
                      <td>
                        {item._optimistic ? (
                          <span className="text-muted small">Syncing</span>
                        ) : (
                          <div className="d-flex flex-wrap gap-2">
                            <ShowAttachment attachment={item} />
                            <UpdateAttachment
                              attachment={item}
                              onUpdated={handleAttachmentUpdated}
                            />
                            <DeleteAttachment
                              attachment={item}
                              onDeleted={handleAttachmentDeleted}
                              onError={setError}
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
