"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import CreateProject from "./createProject";
import ListProjects from "./listProjects";
import ListAllMilestones from "../milestones/listAllMilestones";
import CreateMilestone from "../milestones/createMilestone";

export default function ProjectsPage() {
  const listRef = useRef(null);
  const projectsTabRef = useRef(null);
  const milestonesTabRef = useRef(null);
  const [activeTab, setActiveTab] = useState("projects");

  // Toggle visibility of the modular CreateProject form
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingMilestone, setIsCreatingMilestone] = useState(false);
  const [milestoneRefreshKey, setMilestoneRefreshKey] = useState(0);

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

  const selectTab = (tab) => {
    if (tab !== activeTab) {
      setIsCreating(false);
      setIsCreatingMilestone(false);
    }
    setActiveTab(tab);
  };

  const handleTabKeyDown = (event) => {
    let nextTab;
    if (event.key === "ArrowRight" || event.key === "Home") {
      nextTab = "projects";
    } else if (event.key === "ArrowLeft" || event.key === "End") {
      nextTab = "milestones";
    }

    if (event.key === "ArrowRight" && activeTab === "projects") {
      nextTab = "milestones";
    } else if (event.key === "ArrowLeft" && activeTab === "milestones") {
      nextTab = "projects";
    }

    if (nextTab) {
      event.preventDefault();
      selectTab(nextTab);
      (nextTab === "projects"
        ? projectsTabRef.current
        : milestonesTabRef.current
      )?.focus();
    }
  };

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

        {activeTab === "projects" ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setIsCreating((prev) => !prev)}
          >
            {isCreating ? "Close form" : "+ New project"}
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              setIsCreatingMilestone((isOpen) => !isOpen)
            }
          >
            {isCreatingMilestone ? "Close form" : "+ Add milestone"}
          </button>
        )}
      </header>

      <ul className="nav nav-tabs mb-3" role="tablist" aria-label="Projects">
        <li className="nav-item" role="presentation">
          <button
            id="projects-tab"
            className={`nav-link ${activeTab === "projects" ? "active" : ""}`}
            type="button"
            role="tab"
            ref={projectsTabRef}
            tabIndex={activeTab === "projects" ? 0 : -1}
            aria-selected={activeTab === "projects"}
            aria-controls="projects-panel"
            onClick={() => selectTab("projects")}
            onKeyDown={handleTabKeyDown}
          >
            Projects
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            id="milestones-tab"
            className={`nav-link ${activeTab === "milestones" ? "active" : ""}`}
            type="button"
            role="tab"
            ref={milestonesTabRef}
            tabIndex={activeTab === "milestones" ? 0 : -1}
            aria-selected={activeTab === "milestones"}
            aria-controls="milestones-panel"
            onClick={() => selectTab("milestones")}
            onKeyDown={handleTabKeyDown}
          >
            Milestones
          </button>
        </li>
      </ul>

      <div className="tab-content">
        <section
          id="projects-panel"
          className={`tab-pane fade ${
            activeTab === "projects" ? "show active" : ""
          }`}
          role="tabpanel"
          aria-labelledby="projects-tab"
          tabIndex={0}
        >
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

          {statusMessage && (
            <div className="alert alert-success" role="status">
              {statusMessage}
            </div>
          )}

          {error && (
            <div className="alert alert-warning" role="alert">
              {error}
            </div>
          )}

          <ListProjects
            ref={listRef}
            onStatusMessage={(msg) => {
              setError("");
              setStatusMessage(msg);
            }}
            onError={(msg) => setError(msg)}
          />
        </section>

        <section
          id="milestones-panel"
          className={`tab-pane fade ${
            activeTab === "milestones" ? "show active" : ""
          }`}
          role="tabpanel"
          aria-labelledby="milestones-tab"
          tabIndex={0}
        >
          {activeTab === "milestones" && (
            <>
              {isCreatingMilestone && (
                <CreateMilestone
                  onCreated={(acceptedMessage) => {
                    setStatusMessage(
                      acceptedMessage || "Milestone creation accepted.",
                    );
                    setIsCreatingMilestone(false);
                    setMilestoneRefreshKey((key) => key + 1);
                  }}
                  onCancel={() => setIsCreatingMilestone(false)}
                />
              )}
              {statusMessage && (
                <div className="alert alert-success" role="status">
                  {statusMessage}
                </div>
              )}
              <ListAllMilestones refreshKey={milestoneRefreshKey} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
