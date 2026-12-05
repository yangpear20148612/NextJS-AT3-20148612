"use client";

import { useEffect, useState } from "react";
import createChecklistItem from "./createChecklistItem";
import deleteChecklistItem from "./deleteChecklistItem";
import listAllChecklistItems from "./listAllChecklistItems";
import updateChecklistItem from "./updateChecklistItem";
import styles from "./ChecklistItems.module.css";

function isCompleted(item) {
  return item.completed === true || Number(item.completed) === 1;
}

export default function ChecklistItems({ taskId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingItemIds, setUpdatingItemIds] = useState([]);
  const [deletingItemIds, setDeletingItemIds] = useState([]);
  const [newItemLabel, setNewItemLabel] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadItems() {
      setLoading(true);
      setError("");

      try {
        const allItems = await listAllChecklistItems();
        if (active) {
          setItems(
            allItems.filter(
              (item) => String(item.task_id) === String(taskId),
            ),
          );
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
  }, [taskId]);

  const handleCompletionChange = async (item, completed) => {
    const itemId = String(item.id);
    setUpdatingItemIds((current) => [...current, itemId]);
    setError("");

    try {
      await updateChecklistItem(item, completed);
      setItems((current) =>
        current.map((currentItem) =>
          currentItem.id === item.id ? { ...currentItem, completed } : currentItem,
        ),
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not update checklist item.",
      );
    } finally {
      setUpdatingItemIds((current) =>
        current.filter((id) => id !== itemId),
      );
    }
  };

  const handleDeleteItem = async (item) => {
    const itemId = String(item.id);
    if (!item.id || deletingItemIds.includes(itemId)) {
      return;
    }

    const itemLabel = item.label || "this checklist item";
    if (!window.confirm(`Delete "${itemLabel}"?`)) {
      return;
    }

    setDeletingItemIds((current) => [...current, itemId]);
    setError("");

    try {
      await deleteChecklistItem(item.id);
      setItems((current) =>
        current.filter((currentItem) => String(currentItem.id) !== itemId),
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not delete checklist item.",
      );
    } finally {
      setDeletingItemIds((current) =>
        current.filter((id) => id !== itemId),
      );
    }
  };

  const handleCreateItem = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError("");

    try {
      await createChecklistItem(taskId, newItemLabel);
      setNewItemLabel("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not create checklist item.",
      );
      setCreating(false);
      return;
    }

    try {
      const allItems = await listAllChecklistItems();
      setItems(
        allItems.filter((item) => String(item.task_id) === String(taskId)),
      );
    } catch (err) {
      setError(
        `Checklist item was created, but the list could not be refreshed. ${
          err.response?.data?.message || err.message || ""
        }`.trim(),
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <section aria-label="Checklist items" className="mb-2">
      <h3 className="h6 mb-2">Checklist Items</h3>

      {error && (
        <div className="alert alert-warning py-2 small" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-muted small" role="status">
          Loading checklist items...
        </div>
      ) : !error && items.length === 0 ? (
        <div className="text-muted small" role="status">
          No checklist items found.
        </div>
      ) : !error ? (
        <div className="d-flex flex-column gap-2">
          {items.map((item) => {
            const completed = isCompleted(item);
            const itemId = String(item.id);

            return (
              <div className={styles.itemRow} key={item.id}>
                <div className={`form-check ${styles.itemCheck}`}>
                  <input
                    id={`checklist-item-${itemId}`}
                    type="checkbox"
                    className="form-check-input"
                    checked={completed}
                    disabled={
                      updatingItemIds.includes(itemId) ||
                      deletingItemIds.includes(itemId)
                    }
                    onChange={(event) =>
                      handleCompletionChange(item, event.target.checked)
                    }
                  />
                  <label
                    className="form-check-label"
                    htmlFor={`checklist-item-${itemId}`}
                  >
                    {item.label || "Untitled checklist item"}
                  </label>
                </div>
                <button
                  type="button"
                  className={styles.deleteButton}
                  aria-label={`Delete ${item.label || "checklist item"}`}
                  title={`Delete ${item.label || "checklist item"}`}
                  disabled={deletingItemIds.includes(itemId)}
                  onClick={() => handleDeleteItem(item)}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 448 512"
                    focusable="false"
                  >
                    <path
                      fill="currentColor"
                      d="M136.7 5.9 128 32H32C14.3 32 0 46.3 0 64s14.3 32 32 32h384c17.7 0 32-14.3 32-32s-14.3-32-32-32h-96l-8.7-26.1C306.9-7.2 294.7-16 280.9-16H167.1c-13.8 0-26 8.8-30.4 21.9ZM416 144H32l21.1 323.1c1.6 25.3 22.6 44.9 47.9 44.9h246c25.3 0 46.3-19.6 47.9-44.9L416 144Z"
                    />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className={styles.createControls} role="group" aria-label="Add checklist item">
        <input
          type="text"
          className={`form-control ${styles.createInput}`}
          placeholder="Add an item"
          aria-label="Add a checklist item"
          value={newItemLabel}
          onChange={(event) => {
            setNewItemLabel(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              handleCreateItem(event);
            }
          }}
          disabled={creating}
          required
        />
        <button
          type="button"
          className={`btn btn-outline-secondary ${styles.createButton}`}
          disabled={creating}
          onClick={handleCreateItem}
        >
          {creating ? "Adding..." : "Add"}
        </button>
      </div>
    </section>
  );
}