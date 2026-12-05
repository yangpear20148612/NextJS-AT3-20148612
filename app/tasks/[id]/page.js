"use client";

import { use } from "react";
import ShowTask from "../showTask";

export default function TaskRoutePage({ params }) {
  const { id } = use(params);
  return <ShowTask taskId={id} />;
}
