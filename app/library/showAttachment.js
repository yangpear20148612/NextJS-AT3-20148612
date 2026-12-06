"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";

function extractAttachment(payload) {
  const attachment =
    payload?.data?.attachment ||
    payload?.attachment ||
    payload?.data ||
    payload;
  if (
    !attachment ||
    typeof attachment !== "object" ||
    Array.isArray(attachment)
  ) {
    throw new Error(
      "The attachment endpoint returned an unexpected response format.",
    );
  }
  return attachment;
}

function getAssigneeLabel(assignedTo) {
  if (!assignedTo) {
    return "Unassigned";
  }
  if (typeof assignedTo === "string") {
    return "Assigned user";
  }

  const email =
    typeof assignedTo.email === "string"
      ? assignedTo.email
      : assignedTo.email?.address;
  return assignedTo.name || email || "Assigned user";
}

export default function ShowAttachment({ attachment }) {
  const [isOpen, setIsOpen] = useState(false);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    let active = true;

    async function loadAttachment() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get(
          `/attachments/${encodeURIComponent(attachment.id)}`,
        );
        const loadedAttachment = extractAttachment(response.data);
        if (active) {
          setDetails(loadedAttachment);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Could not load attachment details.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAttachment();
    return () => {
      active = false;
    };
  }, [attachment.id, isOpen]);

  const title =
    details?.file_name ||
    details?.name ||
    details?.title ||
    details?.filename ||
    attachment.file_name ||
    attachment.name ||
    attachment.title ||
    "Attachment details";
  const project =
    details?.project?.name ||
    details?.project?.title ||
    (details?.project_id || details?.project ? "Associated project" : "No project");
  const added =
    details?.created?.human ||
    details?.created?.string ||
    (typeof details?.created === "string" ? details.created : null) ||
    details?.created_at ||
    details?.updated_at;

  return (
    <>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm"
        aria-label={`View ${title}`}
        disabled={!attachment.id || attachment._optimistic}
        onClick={() => setIsOpen(true)}
      >
        View
      </button>
      {isOpen && (
        <>
          <div
            className="modal d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`show-attachment-title-${attachment.id}`}
          >
            <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
              <div className="modal-content">
                <div className="modal-header">
                  <h2
                    id={`show-attachment-title-${attachment.id}`}
                    className="modal-title fs-5"
                  >
                    {loading ? "Loading attachment..." : title}
                  </h2>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setIsOpen(false)}
                  />
                </div>
                <div className="modal-body">
                  {error && (
                    <div className="alert alert-warning mb-0" role="alert">
                      {error}
                    </div>
                  )}
                  {loading && (
                    <div className="text-center py-4">
                      <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">
                          Loading attachment details...
                        </span>
                      </div>
                    </div>
                  )}
                  {!loading && details && (
                    <dl className="row mb-0">
                      <dt className="col-sm-3">Description</dt>
                      <dd className="col-sm-9">
                        {details.description || "No description provided."}
                      </dd>

                      <dt className="col-sm-3">Status</dt>
                      <dd className="col-sm-9">
                        {details.status
                          ? String(details.status).replace(/_/g, " ")
                          : "Not specified"}
                      </dd>

                      <dt className="col-sm-3">Due date</dt>
                      <dd className="col-sm-9">
                        {details.due_date || "No due date"}
                      </dd>

                      <dt className="col-sm-3">Project</dt>
                      <dd className="col-sm-9">{project}</dd>

                      <dt className="col-sm-3">Assigned to</dt>
                      <dd className="col-sm-9">
                        {getAssigneeLabel(details.assigned_to)}
                      </dd>

                      {added && (
                        <>
                          <dt className="col-sm-3">Added</dt>
                          <dd className="col-sm-9">
                            {String(added).split("T")[0]}
                          </dd>
                        </>
                      )}
                    </dl>
                  )}
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setIsOpen(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop show" />
        </>
      )}
    </>
  );
}