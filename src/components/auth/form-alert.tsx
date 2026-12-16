import type { FormState } from "@/schemas/auth";

export function FormAlert({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-control border border-red-700/30 bg-red-50 px-3 py-2 text-sm text-red-800">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="rounded-control border border-jade/30 bg-jade/10 px-3 py-2 text-sm text-jade">
        {state.message}
      </p>
    );
  return null;
}
