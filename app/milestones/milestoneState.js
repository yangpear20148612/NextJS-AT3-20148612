function getProjectId(milestone) {
  return String(milestone.project_id || milestone.project?.id || "");
}

function getWorkspaceId(milestone) {
  return String(milestone.workspace_id || milestone.workspace?.id || "");
}

function sameMilestone(left, right) {
  return (
    getProjectId(left) === getProjectId(right) &&
    getWorkspaceId(left) === getWorkspaceId(right) &&
    String(left.title || "") === String(right.title || "") &&
    String(left.description || "") === String(right.description || "") &&
    String(left.due_date || "").slice(0, 10) ===
      String(right.due_date || "").slice(0, 10) &&
    String(left.completed_at || "").slice(0, 10) ===
      String(right.completed_at || "").slice(0, 10)
  );
}

export function mergeMilestones(serverMilestones, localMilestones = []) {
  const unmatchedServerMilestones = [...serverMilestones];
  const pendingMilestones = [];

  for (const localMilestone of localMilestones) {
    if (!localMilestone?._localCreated) {
      continue;
    }

    const matchingIndex = unmatchedServerMilestones.findIndex((milestone) =>
      localMilestone._optimistic
        ? sameMilestone(milestone, localMilestone)
        : String(milestone.id) === String(localMilestone.id),
    );

    if (matchingIndex === -1) {
      pendingMilestones.push(localMilestone);
    } else {
      unmatchedServerMilestones.splice(matchingIndex, 1);
    }
  }

  return [...pendingMilestones, ...serverMilestones];
}
