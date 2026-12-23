import { useEffect, useState } from "react";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

// Confirmation modal used before destructive actions (cancel, block, remove).
// When reasonLabel is set, a text reason is collected and passed to onConfirm.
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  variant = "primary",
  loading = false,
  reasonLabel,
  reasonRequired = false,
  reasonMinLength = 3,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (reasonLabel && reasonRequired && trimmed.length < reasonMinLength) {
      setError(`Please enter a reason (at least ${reasonMinLength} characters)`);
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <Modal open={open} onClose={loading ? undefined : onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {message && <p className="text-sm text-slate-600">{message}</p>}
        {reasonLabel && (
          <div>
            <label htmlFor="confirm-reason" className="block text-xs font-semibold text-ink mb-1.5">
              {reasonLabel} {reasonRequired && <span className="text-brand">*</span>}
            </label>
            <textarea
              id="confirm-reason"
              rows={3}
              maxLength={255}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError("");
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                error ? "border-brand focus:ring-brand/20" : "border-slate-300 focus:border-brand focus:ring-brand/20"
              }`}
            />
            {error && <p className="mt-1 text-xs font-medium text-brand">{error}</p>}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Go back
          </Button>
          <Button type="submit" variant={variant} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
