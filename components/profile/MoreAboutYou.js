"use client";

// The optional basics and prompts, as form fields. Both profile editors use
// these inside their own sections (Settings and the Clubbers profile panel).
// Each returns grid children for a two-column form.

import { ANSWER_LIMIT, BASICS, HABITS, MAX_PROMPTS, PROMPTS } from "@/lib/profileFields.mjs";

export function BasicsFields({ draft, onChange, fieldClass, labelClass }) {
  return (
    <>
      {BASICS.map(({ key, label, limit, placeholder }) => (
        <label key={key} className={labelClass}>
          {label}
          <input name={key} value={draft[key] || ""} onChange={onChange} maxLength={limit} placeholder={placeholder} className={fieldClass} />
        </label>
      ))}
      {[["drinks", "Drinking"], ["smokes", "Smoking"]].map(([key, label]) => (
        <label key={key} className={labelClass}>
          {label}
          <select name={key} value={draft[key] || ""} onChange={onChange} className={fieldClass}>
            <option value="">Don&apos;t show</option>
            {HABITS.map((habit) => <option key={habit}>{habit}</option>)}
          </select>
        </label>
      ))}
    </>
  );
}

// Three prompt slots: pick a question, write an answer. Empty slots are not saved.
export function PromptFields({ draft, setDraft, fieldClass, labelClass, mutedClass }) {
  const slots = Array.from({ length: MAX_PROMPTS }, (_, index) => draft.prompts?.[index] || { question: "", answer: "" });
  const change = (index, part, value) => {
    setDraft((current) => {
      const next = Array.from({ length: MAX_PROMPTS }, (_, at) => ({ question: "", answer: "", ...(current.prompts?.[at] || {}) }));
      next[index] = { ...next[index], [part]: value };
      return { ...current, prompts: next };
    });
  };
  const taken = (index) => new Set(slots.filter((_, at) => at !== index).map((slot) => slot.question).filter(Boolean));

  return slots.map((slot, index) => (
    <div key={index} className="grid gap-3 sm:col-span-2">
      <label className={labelClass}>
        Prompt {index + 1}
        <select value={slot.question} onChange={(event) => change(index, "question", event.target.value)} className={fieldClass}>
          <option value="">Choose a prompt</option>
          {PROMPTS.map((prompt) => <option key={prompt} disabled={taken(index).has(prompt)}>{prompt}</option>)}
        </select>
      </label>
      {slot.question && (
        <label className={labelClass}>
          <span className="flex items-baseline justify-between gap-3">
            <span>Your answer</span>
            <span className={mutedClass}>{slot.answer.length}/{ANSWER_LIMIT}</span>
          </span>
          <textarea rows={2} maxLength={ANSWER_LIMIT} value={slot.answer} onChange={(event) => change(index, "answer", event.target.value)} className={`${fieldClass} min-h-20 resize-none py-3 leading-6`} />
        </label>
      )}
    </div>
  ));
}
