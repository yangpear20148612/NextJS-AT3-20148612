"use client";

import { useState } from "react";
import api from "../../lib/api";

export default function CreateProject({ onCreated, onCancel }) {
  // Controlled inputs for the new project fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  // Track submission status and validation/API error messages
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Reset form state and close when Cancel is clicked
  const handleCancelClick = () => {
    setName("");
    setDescription("");
    setError("");
    if (onCancel) {
      onCancel();
    }
  };

  // Submit POST /projects with { name, description }
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter a project name.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      // Matches Postman: POST {{base_url}}/projects with { name, description }
      // Custom headers and Bearer token are attached via lib/api.js
      const res = await api.post("/projects", {
        name: name.trim(),
        description: description.trim(),
      });

      const acceptedMessage =
        res.data?.message || "We have accepted your request.";

      setName("");
      setDescription("");

      if (onCreated) {
        await onCreated(acceptedMessage);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not create project. Please check your inputs and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="New project form" className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5 mb-3">New project</h2>

        {error && (
          <div className="alert alert-danger py-2 small" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label
              htmlFor="create-project-name"
              className="form-label d-flex align-items-center fw-medium"
            >
              Project Name
            </label>
            <input
              id="create-project-name"
              type="text"
              className="form-control"
              placeholder="Enter a project name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="mb-3">
            <label
              htmlFor="create-project-description"
              className="form-label d-flex align-items-center fw-medium"
            >
              Description
            </label>
            <textarea
              id="create-project-description"
              rows={4}
              className="form-control"
              placeholder="Describe the project"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="d-flex gap-2">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submitting}
            >
              {submitting ? "Adding..." : "Add project"}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={handleCancelClick}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
