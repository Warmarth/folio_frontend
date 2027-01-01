"use client";

import { FormEvent, useState } from "react";
import { Notice } from "@/app/components/ui";
import type { CourseFields } from "@/lib/api/paid";
import { naira } from "@/lib/format";
import { useAction } from "@/lib/useAction";

/** What a course is called, what it is about, and its price. */
export default function CourseForm({
  start,
  cut,
  label,
  onSave,
}: {
  start?: CourseFields;
  cut?: number; // Folio's percentage of a sale
  label: string;
  onSave: (fields: CourseFields) => Promise<unknown>;
}) {
  const [title, setTitle] = useState(start?.title ?? "");
  const [description, setDescription] = useState(start?.description ?? "");
  const [price, setPrice] = useState(String(start?.price ?? ""));
  const save = useAction();
  const amount = Number(price);

  function submit(event: FormEvent) {
    event.preventDefault();
    save.run(() => onSave({ title, description, price: amount }));
  }

  return (
    <form onSubmit={submit} className="card max-w-2xl space-y-5 p-5">
      <div>
        <label htmlFor="title" className="label">
          Title
        </label>
        <input
          id="title"
          required
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="input"
        />
      </div>
      <div>
        <label htmlFor="description" className="label">
          What learners will learn
        </label>
        <textarea
          id="description"
          required
          rows={5}
          maxLength={5000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="input"
        />
      </div>
      <div>
        <label htmlFor="price" className="label">
          Price in naira
        </label>
        <input
          id="price"
          type="number"
          required
          min={0}
          max={1_000_000}
          step={1}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          className="input sm:max-w-48"
        />
        <p className="hint">
          {amount > 0 && cut !== undefined
            ? `You get ${naira((amount * (100 - cut)) / 100)} of each sale. Folio keeps ${cut}%.`
            : "Use 0 for a free course, or at least ₦500."}
        </p>
      </div>
      {save.error && <Notice kind="error">{save.error}</Notice>}
      <button type="submit" disabled={save.busy} className="btn btn-primary">
        {save.busy ? "Saving..." : label}
      </button>
    </form>
  );
}
