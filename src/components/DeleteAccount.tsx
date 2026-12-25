"use client";

import { useState, useTransition } from "react";
import { deleteAccount } from "@/app/login/actions";
import WarnButton from "./WarnButton";

export default function DeleteAccount() {
  const [failed, setFailed] = useState(false);
  const [busy, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      setFailed(false);
      await deleteAccount(); // Leads to the login page if it worked.
      startTransition(() => setFailed(true));
    });
  }

  return (
    <>
      <WarnButton
        label="Delete account"
        warning="This deletes your progress, answers and saved code for good. The courses you built stay, without a link to you."
        keepLabel="Cancel"
        onConfirm={confirm}
      />
      <p role="alert" className="mt-3 text-fail empty:hidden">
        {failed && !busy && "Your account was not deleted. Try again."}
      </p>
    </>
  );
}
