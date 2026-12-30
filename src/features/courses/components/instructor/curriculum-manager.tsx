"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircleIcon,
  Badge,
  Button,
  Card,
  Input,
  PlusIcon,
  TrashIcon,
} from "@/components/ui";
import {
  createLessonAction,
  createModuleAction,
  deleteLessonAction,
  deleteModuleAction,
  reorderLessonsAction,
  reorderModulesAction,
  updateLessonAction,
  updateModuleAction,
} from "../../instructor-actions";
import type { InstructorModuleItem } from "../../instructor-service";
import { INSTRUCTOR_LESSON_TYPES } from "../../instructor-validation";
import type { LessonTypeDb } from "../../types";

const LESSON_TYPE_LABEL: Record<LessonTypeDb, string> = {
  READING: "Reading",
  EXERCISE: "Exercise",
  PROJECT: "Project",
  QUIZ: "Quiz",
};

export interface CurriculumManagerProps {
  courseId: string;
  modules: InstructorModuleItem[];
}

export function CurriculumManager({ courseId, modules }: CurriculumManagerProps) {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add module state
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [newModuleDescription, setNewModuleDescription] = useState("");

  // Edit module state
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editModuleTitle, setEditModuleTitle] = useState("");
  const [editModuleDescription, setEditModuleDescription] = useState("");

  // Add lesson state (tracks which module's form is open)
  const [addingLessonModuleId, setAddingLessonModuleId] = useState<string | null>(
    null,
  );
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonType, setNewLessonType] = useState<LessonTypeDb>("READING");
  const [newLessonDuration, setNewLessonDuration] = useState("20");
  const [newLessonDescription, setNewLessonDescription] = useState("");
  const [newLessonContent, setNewLessonContent] = useState("");
  const [newLessonPublished, setNewLessonPublished] = useState(false);

  // Edit lesson state
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [editLessonTitle, setEditLessonTitle] = useState("");
  const [editLessonType, setEditLessonType] = useState<LessonTypeDb>("READING");
  const [editLessonDuration, setEditLessonDuration] = useState("20");
  const [editLessonDescription, setEditLessonDescription] = useState("");
  const [editLessonContent, setEditLessonContent] = useState("");
  const [editLessonPublished, setEditLessonPublished] = useState(false);

  async function handleAddModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyKey) return;
    setBusyKey("add-module");
    setError(null);

    try {
      const res = await createModuleAction({
        courseId,
        title: newModuleTitle,
        description: newModuleDescription,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to create module.");
        return;
      }
      setNewModuleTitle("");
      setNewModuleDescription("");
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  function startEditModule(mod: InstructorModuleItem) {
    setEditingModuleId(mod.id);
    setEditModuleTitle(mod.title);
    setEditModuleDescription(mod.description ?? "");
    setError(null);
  }

  async function handleSaveModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingModuleId || busyKey) return;
    setBusyKey(`edit-mod-${editingModuleId}`);
    setError(null);

    try {
      const res = await updateModuleAction({
        moduleId: editingModuleId,
        title: editModuleTitle,
        description: editModuleDescription,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to update module.");
        return;
      }
      setEditingModuleId(null);
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteModule(moduleId: string, title: string) {
    if (busyKey) return;
    const confirmed = window.confirm(
      `Delete "${title}" and all lessons inside it? This cannot be undone.`,
    );
    if (!confirmed) return;

    setBusyKey(`del-mod-${moduleId}`);
    setError(null);
    try {
      const res = await deleteModuleAction({ moduleId });
      if (!res.ok) {
        setError(res.error ?? "Unable to delete module.");
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleMoveModule(index: number, direction: -1 | 1) {
    if (busyKey) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= modules.length) return;

    const reordered = modules.map((m) => m.id);
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setBusyKey(`move-mod-${moved}`);
    setError(null);
    try {
      const res = await reorderModulesAction({
        courseId,
        orderedModuleIds: reordered,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to reorder modules.");
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  function openAddLesson(moduleId: string) {
    setAddingLessonModuleId(moduleId);
    setNewLessonTitle("");
    setNewLessonType("READING");
    setNewLessonDuration("20");
    setNewLessonDescription("");
    setNewLessonContent("");
    setNewLessonPublished(false);
    setError(null);
  }

  async function handleCreateLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!addingLessonModuleId || busyKey) return;
    setBusyKey(`add-lesson-${addingLessonModuleId}`);
    setError(null);

    try {
      const res = await createLessonAction({
        moduleId: addingLessonModuleId,
        title: newLessonTitle,
        lessonType: newLessonType,
        durationMinutes: Number(newLessonDuration),
        description: newLessonDescription,
        content: newLessonContent,
        isPublished: newLessonPublished,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to create lesson.");
        return;
      }
      setAddingLessonModuleId(null);
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  function startEditLesson(lesson: InstructorModuleItem["lessons"][number]) {
    setEditingLessonId(lesson.id);
    setEditLessonTitle(lesson.title);
    setEditLessonType(lesson.lessonType);
    setEditLessonDuration(String(lesson.durationMinutes));
    setEditLessonDescription(lesson.description ?? "");
    setEditLessonContent(lesson.content ?? "");
    setEditLessonPublished(lesson.isPublished);
    setError(null);
  }

  async function handleSaveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingLessonId || busyKey) return;
    setBusyKey(`edit-lesson-${editingLessonId}`);
    setError(null);

    try {
      const res = await updateLessonAction({
        lessonId: editingLessonId,
        title: editLessonTitle,
        lessonType: editLessonType,
        durationMinutes: Number(editLessonDuration),
        description: editLessonDescription,
        content: editLessonContent,
        isPublished: editLessonPublished,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to update lesson.");
        return;
      }
      setEditingLessonId(null);
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleLessonPublish(
    lesson: InstructorModuleItem["lessons"][number],
  ) {
    if (busyKey) return;
    setBusyKey(`toggle-lesson-${lesson.id}`);
    setError(null);
    try {
      const res = await updateLessonAction({
        lessonId: lesson.id,
        title: lesson.title,
        lessonType: lesson.lessonType,
        durationMinutes: lesson.durationMinutes,
        description: lesson.description ?? "",
        content: lesson.content ?? "",
        isPublished: !lesson.isPublished,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to update lesson visibility.");
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteLesson(lessonId: string, title: string) {
    if (busyKey) return;
    const confirmed = window.confirm(`Delete lesson "${title}"?`);
    if (!confirmed) return;

    setBusyKey(`del-lesson-${lessonId}`);
    setError(null);
    try {
      const res = await deleteLessonAction({ lessonId });
      if (!res.ok) {
        setError(res.error ?? "Unable to delete lesson.");
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleMoveLesson(
    mod: InstructorModuleItem,
    index: number,
    direction: -1 | 1,
  ) {
    if (busyKey) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= mod.lessons.length) return;

    const reordered = mod.lessons.map((l) => l.id);
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setBusyKey(`move-lesson-${moved}`);
    setError(null);
    try {
      const res = await reorderLessonsAction({
        moduleId: mod.id,
        orderedLessonIds: reordered,
      });
      if (!res.ok) {
        setError(res.error ?? "Unable to reorder lessons.");
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-error-border bg-error-soft px-4 py-3 text-body-sm text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <p>{error}</p>
        </div>
      ) : null}

      {/* Add Module Form */}
      <Card variant="subtle" className="p-5">
        <h3 className="font-display text-[1.0625rem] font-bold text-ink-heading">
          Add Module
        </h3>
        <form onSubmit={handleAddModule} className="mt-3 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              aria-label="New module title"
              placeholder="Module title (e.g. Module 1: Foundations)"
              value={newModuleTitle}
              onChange={(event) => setNewModuleTitle(event.target.value)}
              disabled={busyKey !== null}
              required
            />
            <Input
              aria-label="New module description"
              placeholder="Short summary (optional)"
              value={newModuleDescription}
              onChange={(event) => setNewModuleDescription(event.target.value)}
              disabled={busyKey !== null}
            />
          </div>
          <div>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={busyKey !== null || newModuleTitle.trim().length < 2}
              className="cursor-pointer bg-surface-elevated"
            >
              <PlusIcon className="size-3.5" />
              <span>{busyKey === "add-module" ? "Adding..." : "Add Module"}</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Existing Modules */}
      {modules.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-display text-[1.125rem] font-bold text-ink-heading">
            No modules yet
          </p>
          <p className="mt-1 text-caption text-ink-muted">
            Add your first module above to start building this course&apos;s
            curriculum.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {modules.map((mod, modIndex) => (
            <Card key={mod.id} className="overflow-hidden">
              <div className="border-b border-border-subtle bg-surface/70 px-5 py-4">
                {editingModuleId === mod.id ? (
                  <form
                    onSubmit={handleSaveModule}
                    className="flex flex-col gap-3"
                  >
                    <Input
                      aria-label="Edit module title"
                      value={editModuleTitle}
                      onChange={(event) => setEditModuleTitle(event.target.value)}
                      required
                    />
                    <Input
                      aria-label="Edit module description"
                      placeholder="Short summary (optional)"
                      value={editModuleDescription}
                      onChange={(event) =>
                        setEditModuleDescription(event.target.value)
                      }
                    />
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        disabled={busyKey !== null}
                        className="cursor-pointer"
                      >
                        Save Module
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingModuleId(null)}
                        className="cursor-pointer"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[0.6875rem] text-ink-subtle">
                          #{mod.position}
                        </span>
                        <h3 className="font-display text-[1.125rem] font-bold text-ink-heading">
                          {mod.title}
                        </h3>
                        <Badge variant="default" className="font-mono">
                          {mod.lessons.length}{" "}
                          {mod.lessons.length === 1 ? "lesson" : "lessons"}
                        </Badge>
                      </div>
                      {mod.description ? (
                        <p className="mt-1 text-caption text-ink-muted">
                          {mod.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Move ${mod.title} up`}
                        disabled={modIndex === 0 || busyKey !== null}
                        onClick={() => handleMoveModule(modIndex, -1)}
                        className="cursor-pointer px-2.5"
                      >
                        &uarr;
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Move ${mod.title} down`}
                        disabled={
                          modIndex === modules.length - 1 || busyKey !== null
                        }
                        onClick={() => handleMoveModule(modIndex, 1)}
                        className="cursor-pointer px-2.5"
                      >
                        &darr;
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => startEditModule(mod)}
                        className="cursor-pointer"
                      >
                        Edit
                      </Button>
                      <button
                        type="button"
                        aria-label={`Delete module ${mod.title}`}
                        disabled={busyKey !== null}
                        onClick={() => handleDeleteModule(mod.id, mod.title)}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border border-border text-ink-subtle transition-colors hover:border-error-border hover:bg-error-soft hover:text-error disabled:opacity-50"
                      >
                        <TrashIcon className="size-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Lessons list */}
              <div className="divide-y divide-border-subtle">
                {mod.lessons.map((lesson, lessonIndex) => (
                  <div key={lesson.id} className="px-5 py-3.5">
                    {editingLessonId === lesson.id ? (
                      <form
                        onSubmit={handleSaveLesson}
                        className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
                      >
                        <div className="grid gap-3 sm:grid-cols-[1fr_9rem_7rem]">
                          <Input
                            aria-label="Edit lesson title"
                            value={editLessonTitle}
                            onChange={(event) =>
                              setEditLessonTitle(event.target.value)
                            }
                            required
                          />
                          <select
                            aria-label="Edit lesson type"
                            value={editLessonType}
                            onChange={(event) =>
                              setEditLessonType(event.target.value as LessonTypeDb)
                            }
                            className="min-h-10 rounded-sm border border-border bg-surface-elevated px-2.5 text-caption text-ink"
                          >
                            {INSTRUCTOR_LESSON_TYPES.map((type) => (
                              <option key={type} value={type}>
                                {LESSON_TYPE_LABEL[type]}
                              </option>
                            ))}
                          </select>
                          <Input
                            aria-label="Edit lesson duration in minutes"
                            type="number"
                            min={1}
                            max={600}
                            value={editLessonDuration}
                            onChange={(event) =>
                              setEditLessonDuration(event.target.value)
                            }
                            required
                          />
                        </div>
                        <Input
                          aria-label="Edit lesson description"
                          placeholder="Short description (optional)"
                          value={editLessonDescription}
                          onChange={(event) =>
                            setEditLessonDescription(event.target.value)
                          }
                        />
                        <textarea
                          aria-label="Edit lesson content"
                          rows={4}
                          placeholder="Lesson content (optional)"
                          value={editLessonContent}
                          onChange={(event) =>
                            setEditLessonContent(event.target.value)
                          }
                          className="w-full rounded-sm border border-border bg-surface-elevated px-3 py-2 text-body-sm text-ink"
                        />
                        <label className="inline-flex items-center gap-2 text-caption text-ink">
                          <input
                            type="checkbox"
                            checked={editLessonPublished}
                            onChange={(event) =>
                              setEditLessonPublished(event.target.checked)
                            }
                          />
                          <span>Published (visible when course is published)</span>
                        </label>
                        <div className="flex gap-2">
                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={busyKey !== null}
                            className="cursor-pointer"
                          >
                            Save Lesson
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingLessonId(null)}
                            className="cursor-pointer"
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="mt-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                            {String(lesson.position).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <p className="text-body-sm font-medium text-ink-heading">
                              {lesson.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <Badge variant="blush" className="font-mono">
                                {LESSON_TYPE_LABEL[lesson.lessonType]}
                              </Badge>
                              <Badge
                                variant={lesson.isPublished ? "success" : "outline"}
                                className={
                                  lesson.isPublished
                                    ? "font-mono"
                                    : "border-warning-border bg-warning-soft font-mono text-warning"
                                }
                              >
                                {lesson.isPublished ? "Published" : "Draft"}
                              </Badge>
                              <span className="font-mono text-[0.6875rem] text-ink-subtle">
                                {lesson.durationMinutes} min
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 ps-7 sm:ps-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Move ${lesson.title} up`}
                            disabled={lessonIndex === 0 || busyKey !== null}
                            onClick={() =>
                              handleMoveLesson(mod, lessonIndex, -1)
                            }
                            className="cursor-pointer px-2"
                          >
                            &uarr;
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Move ${lesson.title} down`}
                            disabled={
                              lessonIndex === mod.lessons.length - 1 ||
                              busyKey !== null
                            }
                            onClick={() =>
                              handleMoveLesson(mod, lessonIndex, 1)
                            }
                            className="cursor-pointer px-2"
                          >
                            &darr;
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyKey !== null}
                            onClick={() => handleToggleLessonPublish(lesson)}
                            className="cursor-pointer"
                          >
                            {lesson.isPublished ? "Unpublish" : "Publish"}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busyKey !== null}
                            onClick={() => startEditLesson(lesson)}
                            className="cursor-pointer"
                          >
                            Edit
                          </Button>
                          <button
                            type="button"
                            aria-label={`Delete lesson ${lesson.title}`}
                            disabled={busyKey !== null}
                            onClick={() =>
                              handleDeleteLesson(lesson.id, lesson.title)
                            }
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border border-border text-ink-subtle transition-colors hover:border-error-border hover:bg-error-soft hover:text-error disabled:opacity-50"
                          >
                            <TrashIcon className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Add lesson row / form */}
                <div className="bg-surface/40 px-5 py-3">
                  {addingLessonModuleId === mod.id ? (
                    <form
                      onSubmit={handleCreateLesson}
                      className="flex flex-col gap-3 rounded-lg border border-border bg-surface-elevated p-4"
                    >
                      <div className="grid gap-3 sm:grid-cols-[1fr_9rem_7rem]">
                        <Input
                          aria-label="New lesson title"
                          placeholder="Lesson title"
                          value={newLessonTitle}
                          onChange={(event) =>
                            setNewLessonTitle(event.target.value)
                          }
                          required
                        />
                        <select
                          aria-label="New lesson type"
                          value={newLessonType}
                          onChange={(event) =>
                            setNewLessonType(event.target.value as LessonTypeDb)
                          }
                          className="min-h-10 rounded-sm border border-border bg-surface-elevated px-2.5 text-caption text-ink"
                        >
                          {INSTRUCTOR_LESSON_TYPES.map((type) => (
                            <option key={type} value={type}>
                              {LESSON_TYPE_LABEL[type]}
                            </option>
                          ))}
                        </select>
                        <Input
                          aria-label="Duration in minutes"
                          type="number"
                          min={1}
                          max={600}
                          value={newLessonDuration}
                          onChange={(event) =>
                            setNewLessonDuration(event.target.value)
                          }
                          required
                        />
                      </div>
                      <Input
                        aria-label="New lesson description"
                        placeholder="Short description (optional)"
                        value={newLessonDescription}
                        onChange={(event) =>
                          setNewLessonDescription(event.target.value)
                        }
                      />
                      <textarea
                        aria-label="New lesson content"
                        rows={3}
                        placeholder="Lesson content (optional)"
                        value={newLessonContent}
                        onChange={(event) =>
                          setNewLessonContent(event.target.value)
                        }
                        className="w-full rounded-sm border border-border bg-surface-elevated px-3 py-2 text-body-sm text-ink"
                      />
                      <label className="inline-flex items-center gap-2 text-caption text-ink">
                        <input
                          type="checkbox"
                          checked={newLessonPublished}
                          onChange={(event) =>
                            setNewLessonPublished(event.target.checked)
                          }
                        />
                        <span>Publish immediately (unchecked saves as Draft)</span>
                      </label>
                      <div className="flex gap-2">
                        <Button
                          type="submit"
                          variant="primary"
                          size="sm"
                          disabled={busyKey !== null}
                          className="cursor-pointer"
                        >
                          Save Lesson
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setAddingLessonModuleId(null)}
                          className="cursor-pointer"
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyKey !== null}
                      onClick={() => openAddLesson(mod.id)}
                      className="cursor-pointer bg-surface-elevated"
                    >
                      <PlusIcon className="size-3.5" />
                      <span>Add Lesson</span>
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
