"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import listAllChecklistItems from "./listAllChecklistItems";

function isCompleted(item) {
  return item.completed === true || Number(item.completed) === 1;
}

export default function ChecklistItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadItems() {
      try {
        const checklistItems = await listAllChecklistItems();
        if (active) {
          setItems(checklistItems);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Could not load checklist items.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadItems();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="container-fluid py-3">
      <nav aria-label="breadcrumb" className="mb-2">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/" className="text-decoration-none">
              Dashboard
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Checklist Items
          </li>
        </ol>
      </nav>

      <header className="pb-3 mb-4 border-bottom">
        <h1 className="h4 mb-1">Checklist Items</h1>
        <p className="text-muted small mb-0">
          Checklist items across your tasks.
        </p>
      </header>

      {error && (
        <div className="alert alert-warning" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading checklist items...</span>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="alert alert-info" role="status">
          No checklist items found.
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th scope="col">Checklist item</th>
                <th scope="col">Status</th>
                <th scope="col">Task</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const completed = isCompleted(item);

                return (
                  <tr key={item.id}>
                    <td>{item.label || "Untitled checklist item"}</td>
                    <td>
                      <span
                        className={`badge ${
                          completed ? "text-bg-success" : "text-bg-secondary"
                        }`}
                      >
                        {completed ? "Completed" : "Not completed"}
                      </span>
                    </td>
                    <td>
                      {item.task_id ? (
                        <Link href={`/tasks/${encodeURIComponent(item.task_id)}`}>
                          View task
                        </Link>
                      ) : (
                        "No task"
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
  );
}