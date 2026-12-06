"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import CreateProject from "./createProject";
import ListProjects from "./listProjects";
import ListAllMilestones from "../milestones/listAllMilestones";
import CreateMilestone from "../milestones/createMilestone";
import ListAllComments from "../comments/listAllComments";
import CreateComment from "../comments/createComment";

export default function ProjectsPage() {
  const listRef = useRef(null);
  const projectsTabRef = useRef(null);
  const milestonesTabRef = useRef(null);
  const commentsTabRef = useRef(null);
  const [activeTab, setActiveTab] = useState("projects");

  // Toggle visibility of the modular CreateProject form
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingMilestone, setIsCreatingMilestone] = useState(false);
  const [isCreatingComment, setIsCreatingComment] = useState(false);
  const [milestoneRefreshKey, setMilestoneRefreshKey] = useState(0);
  const [createdMilestones, setCreatedMilestones] = useState([]);
  const [commentRefreshKey, setCommentRefreshKey] = useState(0);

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
      setIsCreatingComment(false);
    }
    setActiveTab(tab);
  };

  const handleTabKeyDown = (event) => {
    const tabs = ["projects", "milestones", "comments"];
    const currentIndex = tabs.indexOf(activeTab);
    let nextIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    selectTab(nextTab);
    const tabRefs = {
      projects: projectsTabRef,
      milestones: milestonesTabRef,
      comments: commentsTabRef,
    };
    tabRefs[nextTab].current?.focus();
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
            Open a project to see its tasks, milestones and comments.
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
        ) : activeTab === "milestones" ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setIsCreatingMilestone((isOpen) => !isOpen)}
          >
            {isCreatingMilestone ? "Close form" : "+ Add milestone"}
          </button>
        ) : activeTab === "comments" ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setIsCreatingComment((isOpen) => !isOpen)}
          >
            {isCreatingComment ? "Close form" : "+ Add comment"}
          </button>
        ) : null}
      </header>

      <ul
        className="nav nav-tabs mb-3"
        role="tablist"
        aria-label="Project sections"
      >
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
        <li className="nav-item" role="presentation">
          <button
            id="comments-tab"
            className={`nav-link ${activeTab === "comments" ? "active" : ""}`}
            type="button"
            role="tab"
            ref={commentsTabRef}
            tabIndex={activeTab === "comments" ? 0 : -1}
            aria-selected={activeTab === "comments"}
            aria-controls="comments-panel"
            onClick={() => selectTab("comments")}
            onKeyDown={handleTabKeyDown}
          >
            Comments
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
                  onCreated={(acceptedMessage, createdMilestone) => {
                    setStatusMessage(
                      acceptedMessage || "Milestone creation accepted.",
                    );
                    setCreatedMilestones((currentMilestones) => [
                      createdMilestone,
                      ...currentMilestones,
                    ]);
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
              <ListAllMilestones
                refreshKey={milestoneRefreshKey}
                createdMilestones={createdMilestones}
              />
            </>
          )}
        </section>

        <section
          id="comments-panel"
          className={`tab-pane fade ${
            activeTab === "comments" ? "show active" : ""
          }`}
          role="tabpanel"
          aria-labelledby="comments-tab"
          tabIndex={0}
        >
          {activeTab === "comments" && (
            <>
              {isCreatingComment && (
                <CreateComment
                  onCreated={(acceptedMessage) => {
                    setStatusMessage(
                      acceptedMessage || "Comment creation accepted.",
                    );
                    setIsCreatingComment(false);
                    setCommentRefreshKey((key) => key + 1);
                  }}
                  onCancel={() => setIsCreatingComment(false)}
                />
              )}
              {statusMessage && (
                <div className="alert alert-success" role="status">
                  {statusMessage}
                </div>
              )}
              <ListAllComments refreshKey={commentRefreshKey} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
