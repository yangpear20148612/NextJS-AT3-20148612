"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import CreateProject from "./createProject";
import ListProjects from "./listProjects";

export default function ProjectsPage() {
  const listRef = useRef(null);

  // Toggle visibility of the modular CreateProject form
  const [isCreating, setIsCreating] = useState(false);

  // Display 202 / API acceptance feedback for 4 seconds
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");

  // Auto-clear statusMessage after 4 seconds
  useEffect(() => {
    if (!statusMessage) return;

    const timer = setTimeout(() => {
      setStatusMessage("");
    }, 4000);

    return () => clearTimeout(timer);
  }, [statusMessage]);

  return (
    <div className="container-fluid py-3">
      {/* Breadcrumb back to Dashboard */}
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/" className="text-decoration-none">
              Dashboard
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Projects
          </li>
        </ol>
      </nav>

      {/* Page Header */}
      <header className="d-flex flex-wrap justify-content-between align-items-start gap-3 pb-3 mb-4 border-bottom">
        <div>
          <h1 className="h4 mb-1">Projects</h1>
          <p className="text-muted small mb-0">
            Open a project to see its tasks, milestones and discussion.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setIsCreating((prev) => !prev)}
        >
          {isCreating ? "Close form" : "+ New project"}
        </button>
      </header>

      {/* Modular CreateProject Form */}
      {isCreating && (
        <CreateProject
          onCreated={async (acceptedMessage) => {
            setError("");
            setStatusMessage(
              acceptedMessage || "We have accepted your request.",
            );
            if (listRef.current?.refresh) {
              await listRef.current.refresh({ showSpinner: false });
            }
            setIsCreating(false);
          }}
          onCancel={() => setIsCreating(false)}
        />
      )}

      {/* 202 / API Acceptance Banner (auto-dismisses after 4 seconds) */}
      {statusMessage && (
        <div className="alert alert-success" role="status">
          {statusMessage}
        </div>
      )}

      {/* Global Error Banner */}
      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {/* Modular GET /projects List */}
      <ListProjects
        ref={listRef}
        onStatusMessage={(msg) => {
          setError("");
          setStatusMessage(msg);
        }}
        onError={(msg) => setError(msg)}
      />
    </div>
  );
}
