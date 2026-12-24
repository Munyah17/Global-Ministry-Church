"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  children: React.ReactNode;
  message: string;
  title?: string;
  confirmLabel?: string;
  className?: string;
  action?: (formData: FormData) => void | Promise<void>;
  onConfirm?: () => void | Promise<void>;
  disabled?: boolean;
  buttonLabel?: string;
};

export function ConfirmActionButton({
  children,
  message,
  title = "Confirm action",
  confirmLabel = "Confirm",
  className,
  action,
  onConfirm,
  disabled,
  buttonLabel,
}: Props) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const confirmRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function confirm() {
    const form = formRef.current;
    setOpen(false);
    if (onConfirm) {
      void onConfirm();
      return;
    }
    if (!form) return;
    if (action) void action(new FormData(form));
    else form.requestSubmit();
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-label={buttonLabel}
        onClick={(event) => {
          formRef.current = event.currentTarget.closest("form");
          setOpen(true);
        }}
      >
        {children}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-navy-950/55 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-action-title"
            className="card w-full max-w-sm border border-navy-200 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="confirm-action-title" className="font-display text-lg font-bold text-navy-950">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-navy-700/85">{message}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full px-4 py-2 text-sm font-semibold text-navy-600 hover:bg-navy-50"
              >
                Cancel
              </button>
              <button
                ref={confirmRef}
                type="button"
                onClick={confirm}
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
