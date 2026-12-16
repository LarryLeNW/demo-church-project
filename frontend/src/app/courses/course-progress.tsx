"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api/client";
import { useAuth } from "@/lib/auth-context";

const noLessons: ReadonlySet<string> = new Set();

interface ProgressSnapshot {
  owner: string;
  attempt: number;
  completed: ReadonlySet<string> | null;
}

interface CourseProgress {
  completed: ReadonlySet<string>;
  status: "loading" | "ready" | "error";
  saving: boolean;
  saveError: boolean;
  retry: () => void;
  setCompletion: (lessonId: string, isCompleted: boolean) => Promise<boolean>;
}

const ProgressContext = createContext<CourseProgress | null>(null);

function withCompletion(previous: ReadonlySet<string>, lessonId: string, isCompleted: boolean) {
  const completed = new Set(previous);
  if (isCompleted) completed.add(lessonId);
  else completed.delete(lessonId);
  return completed;
}

export function CourseProgressProvider({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const owner = user?.id ?? (isLoading ? null : "guest");
  const [attempt, setAttempt] = useState(0);
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>();
  const [savingOwner, setSavingOwner] = useState<string | null>(null);
  const [failedOwner, setFailedOwner] = useState<string | null>(null);
  const inFlight = useRef<string | null>(null);
  const current = snapshot?.owner === owner && snapshot.attempt === attempt ? snapshot : undefined;

  useEffect(() => {
    if (!owner) return;
    const result = (completed: ReadonlySet<string> | null) => setSnapshot({ owner, attempt, completed });

    if (owner === "guest") {
      result(noLessons);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    apiFetch<{ completedLessonIds: string[] }>("/courses/progress/completed", { signal })
      .then(({ completedLessonIds }) => {
        if (!signal.aborted) result(new Set(completedLessonIds));
      })
      .catch(() => {
        if (!signal.aborted) result(null);
      });
    return () => controller.abort();
  }, [owner, attempt]);

  async function setCompletion(lessonId: string, isCompleted: boolean): Promise<boolean> {
    if (!owner || owner === "guest" || !current?.completed || inFlight.current !== null) return false;
    inFlight.current = owner;
    setSavingOwner(owner);
    setFailedOwner(null);

    try {
      const saved = await apiFetch<{ isCompleted: boolean }>(`/courses/lessons/${encodeURIComponent(lessonId)}/progress`, {
        method: "POST",
        body: { isCompleted },
      });
      setSnapshot((previous) => previous?.owner === owner && previous.attempt === attempt && previous.completed
        ? { ...previous, completed: withCompletion(previous.completed, lessonId, saved.isCompleted) }
        : previous);
      return true;
    } catch {
      setFailedOwner(owner);
      return false;
    } finally {
      inFlight.current = null;
      setSavingOwner(null);
    }
  }

  return (
    <ProgressContext.Provider value={{
      completed: current?.completed ?? noLessons,
      status: current ? (current.completed ? "ready" : "error") : "loading",
      saving: savingOwner !== null,
      saveError: owner !== null && failedOwner === owner,
      retry: () => {
        setFailedOwner(null);
        setAttempt((value) => value + 1);
      },
      setCompletion,
    }}>
      {children}
    </ProgressContext.Provider>
  );
}

export function useCourseProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error("Course progress is unavailable outside the courses layout.");
  return progress;
}
