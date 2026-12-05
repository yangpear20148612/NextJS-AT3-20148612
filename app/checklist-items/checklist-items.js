"use client";

import { useEffect, useState } from "react";
import listAllChecklistItems from "./listAllChecklistItems";
import updateChecklistItem from "./updateChecklistItem";

function isCompleted(item) {
  return item.completed === true || Number(item.completed) === 1;
}

export default function ChecklistItems({ taskId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingItemIds, setUpdatingItemIds] = useState([]);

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
              <div className="form-check" key={item.id}>
                <input
                  id={`checklist-item-${itemId}`}
                  type="checkbox"
                  className="form-check-input"
                  checked={completed}
                  disabled={updatingItemIds.includes(itemId)}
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
            );
          })}
        </div>
      ) : null}
    </section>
  );
}