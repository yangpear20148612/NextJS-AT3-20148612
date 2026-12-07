"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
import api from "../../../lib/api";
import ListProjectTasks from "../../tasks/listProjectTasks";
import ListProjectMilestones from "../../milestones/listProjectMilestones";
import ListProjectComments from "../../comments/listProjectComments";
import CreateComment from "../../comments/createComment";

// Normalize single-item or list API payloads cleanly
function extractProject(payload, id) {
  const candidate = payload?.data ?? payload;
  if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
    return candidate;
  }
  if (Array.isArray(candidate)) {
    return candidate.find((item) => String(item.id) === String(id)) || null;
  }
  return null;
}

export default function ProjectDetailPage({ params }) {
  // Unwrap the dynamic route parameter in Next.js 15
  const { id } = use(params);

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateComment, setShowCreateComment] = useState(false);
  const [commentRefreshKey, setCommentRefreshKey] = useState(0);
  const [commentMessage, setCommentMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProject() {
      if (!id) return;
      setLoading(true);
      setError("");

      try {
        // Try single-project endpoint first; fall back to matching from /projects if needed
        const res = await api.get(`/projects/${id}`);
        if (!active) return;
        setProject(extractProject(res.data, id));
      } catch (err) {
        if (!active) return;

        try {
          const listRes = await api.get("/projects");
          if (!active) return;
          const found = extractProject(listRes.data, id);
          if (found) {
            setProject(found);
            setError("");
          } else {
            setError(
              err.response?.data?.message ||
                "Could not load project details from the API.",
            );
          }
        } catch {
          setError(
            err.response?.data?.message ||
              "Could not load project details from the API.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProject();

    return () => {
      active = false;
    };
  }, [id]);

  const title = project?.name || project?.title || "Untitled Project";
  const description =
    project?.description || "No description provided for this project yet.";

  return (
    <div className="container-fluid py-3">
      {/* Breadcrumb back to Dashboard and Projects */}
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/" className="text-decoration-none">
              Dashboard
            </Link>
          </li>
          <li className="breadcrumb-item">
            <Link href="/projects" className="text-decoration-none">
              Projects
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {loading ? "Loading..." : title}
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <header className="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 mb-4 border-bottom">
        <div>
          <h1 className="h4 mb-1">{loading ? "Project Details" : title}</h1>
        </div>

        <Link href="/projects" className="btn btn-outline-secondary btn-sm">
          Back to Projects
        </Link>
      </header>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : (
        <>
          {/* Overview Card */}
          <section className="card shadow-sm mb-4">
            <div className="card-header bg-white py-3">
              <h2 className="h6 mb-0 fw-semibold">Overview</h2>
            </div>
            <div className="card-body">
              <p className="mb-0 text-secondary small">{description}</p>
            </div>
          </section>

          {/*Project Sub-Sections */}
          <div className="row g-3">
            <div className="col-12">
              <ListProjectTasks projectId={id} />
            </div>

            <div className="col-12 col-md-6">
              <div className="card shadow-sm h-100">
                <div className="card-body milestone-sect">
                  <h3 className="h6 fw-semibold">Upcoming Milestones</h3>
                  <ListProjectMilestones
                    projectId={id}
                    workspaceId={
                      project?.workspace_id || project?.workspace?.id || ""
                    }
                  />
                </div>
              </div>
            </div>

            <div className="col-12 col-md-6">
              <div className="card shadow-sm h-100">
                <div className="card-body comments-sect">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h3 className="h6 fw-semibold mb-0">Comments</h3>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => {
                        setShowCreateComment((isVisible) => !isVisible);
                        setCommentMessage("");
                      }}
                    >
                      {showCreateComment ? "Cancel" : "Add comment"}
                    </button>
                  </div>

                  {commentMessage && (
                    <div className="alert alert-success py-2 small" role="status">
                      {commentMessage}
                    </div>
                  )}

                  {showCreateComment && (
                    <CreateComment
                      projectId={id}
                      onCancel={() => setShowCreateComment(false)}
                      onCreated={(acceptedMessage) => {
                        setCommentMessage(
                          acceptedMessage || "Comment creation accepted.",
                        );
                        setShowCreateComment(false);
                        setCommentRefreshKey((key) => key + 1);
                      }}
                    />
                  )}

                  <ListProjectComments
                    projectId={id}
                    refreshKey={commentRefreshKey}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
