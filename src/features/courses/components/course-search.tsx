"use client";

import { CloseIcon, Input, SearchIcon } from "@/components/ui";

export interface CourseSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function CourseSearch({ value, onChange }: CourseSearchProps) {
  return (
    <div className="relative w-full">
      <label htmlFor="courses-search" className="sr-only">
        Search courses
      </label>
      <Input
        id="courses-search"
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search courses by title, topic, or instructor..."
        leadingIcon={<SearchIcon className="size-4" />}
        className="min-h-11 rounded-pill bg-surface-elevated pe-10"
      />
      {value.length > 0 ? (
        <button
          type="button"
          aria-label="Clear course search"
          onClick={() => onChange("")}
          className="absolute end-3 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-pill text-ink-subtle transition-colors hover:bg-blush/50 hover:text-primary"
        >
          <CloseIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
