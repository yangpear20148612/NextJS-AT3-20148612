"use client";

import { useState, useEffect, useRef } from "react";
import api from "../../lib/api";
import styles from "./People.module.css";

export default function PeoplePage() {
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      setError("");

      try {
        const res = await api.get("/users");
        setUsers(res.data?.data || []);
        setMeta(res.data?.meta || null);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load users from the API.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (selectedUser && !dialog.open) {
      dialog.showModal();
    } else if (!selectedUser && dialog.open) {
      dialog.close();
    }
  }, [selectedUser]);

  const selectedEmail =
    typeof selectedUser?.email === "string"
      ? selectedUser.email
      : selectedUser?.email?.address;

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h4 mb-0">People</h1>
        {meta && (
          <span className="badge text-bg-secondary">
            Page {meta.current_page} · {users.length} shown
          </span>
        )}
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      ) : users.length === 0 ? (
        <div className="alert alert-light border">No users found.</div>
      ) : (
        <div className="row g-3">
          {users.map((user) => (
            <div key={user.id} className="col-12 col-sm-6 col-lg-4">
              <div className="card h-100 shadow-sm">
                <div className="card-body d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <h2 className="h6 fw-semibold mb-0">{user.name}</h2>
                      <span
                        className={`badge ${
                          user.email?.verified
                            ? "text-bg-success"
                            : "text-bg-secondary"
                        }`}
                      >
                        {user.email?.verified ? "Verified" : "Unverified"}
                      </span>
                    </div>

                    <p className="text-muted small mb-2">
                      {user.email?.address}
                    </p>
                  </div>

                  <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                    <span
                      className="text-muted small"
                      title={user.created?.string}
                    >
                      Joined {user.created?.human}
                    </span>

                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => setSelectedUser(user)}
                    >
                      View
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="people-user-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          setSelectedUser(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setSelectedUser(null);
          }
        }}
      >
        {selectedUser && (
          <div className={`card shadow-sm ${styles.card}`}>
            <div className="card-header bg-white d-flex justify-content-between align-items-center gap-3">
              <h2
                className="h5 mb-0"
                id="people-user-dialog-title"
              >
                {selectedUser.name || "User details"}
              </h2>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={() => setSelectedUser(null)}
              />
            </div>
            <div className="card-body">
              <h3 className="form-label small text-muted mb-1">
                Email address
              </h3>
              {selectedEmail ? (
                <a href={`mailto:${selectedEmail}`} className="text-break">
                  {selectedEmail}
                </a>
              ) : (
                <p className="mb-0 text-muted">No email address available.</p>
              )}
            </div>
            <div className="card-footer bg-white d-flex justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setSelectedUser(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
