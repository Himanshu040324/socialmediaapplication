"use client";

import { useState, useTransition } from "react";
import { signInAgainAction } from "@/actions/accountActions";
import FormError from "@/components/auth/FormError";
import SubmitButton from "@/components/auth/SubmitButton";
import { callAction } from "@/lib/callAction";

// For accounts without a password. After signing in, the person comes back to the page
// for deleting their account and can confirm it there.
export default function SignInAgain({ providers, initialError = "" }) {
  const [error, setError] = useState(initialError);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e, { id, name }) {
    e.preventDefault();
    setError("");

    startTransition(async () => {
      const result = await callAction(
        () => signInAgainAction(id),
        `Could not open ${name}. Check your connection and try again.`,
      );
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] leading-normal text-mv-text">
        First sign in again, so that we know it&apos;s you. After that, you can delete your
        account here.
      </p>
      <FormError message={error} />
      {providers.map((provider) => (
        <form
          key={provider.id}
          onSubmit={(e) => handleSubmit(e, provider)}
          className="flex flex-col"
        >
          <SubmitButton isPending={isPending} pendingLabel="One moment...">
            Sign in with {provider.name}
          </SubmitButton>
        </form>
      ))}
    </div>
  );
}
