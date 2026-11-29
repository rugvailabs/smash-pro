"use client";

import { useState } from "react";
import { ActionError, useAdminCall } from "@/components/admin-actions";
import { AuditNote, btnEmberSm, btnGhostSm, inputCls, labelCls } from "@/components/admin-ui";
import { Modal } from "@/components/modal";
import type { AdminBrandRow } from "@/lib/admin-types";

/* Single "Edit" action per brand row, opening both Modify and Delete in
   one place — a brand with products still assigned can't be deleted
   (same reasoning as product delete: reassign or deactivate those
   products first, never leave them pointing at a brand that no longer
   exists), so Delete there is disabled with an explanation instead of
   hidden. */

export function EditBrandButton({ brand }: { brand: AdminBrandRow }) {
  const { busy, error, call, setError } = useAdminCall();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(brand.name);
  const [notes, setNotes] = useState(brand.notes ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);

  const openEdit = () => {
    setName(brand.name);
    setNotes(brand.notes ?? "");
    setConfirmDelete(false);
    setDelError(null);
    setError(null);
    setOpen(true);
  };
  const close = () => setOpen(false);

  const canSave = name.trim().length > 0 && !busy;
  const save = async () => {
    if (!canSave) return;
    if (
      await call(`/api/admin/brands/${brand.id}`, {
        method: "PATCH",
        body: { name: name.trim(), notes: notes.trim() || null },
        done: `${name.trim()} updated.`,
      })
    ) {
      close();
    }
  };

  const deleteBrand = async () => {
    setDelBusy(true);
    setDelError(null);
    try {
      const res = await fetch(`/api/admin/brands/${brand.id}`, { method: "DELETE" });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setDelError(data?.error ?? "The delete could not be completed — please try again.");
        return;
      }
      close();
    } catch {
      setDelError("The delete could not be completed — check your connection and try again.");
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={openEdit}
        aria-label={`Edit ${brand.name}`}
        className="font-mono text-[10px] uppercase tracking-wide text-n600 underline-offset-2 hover:text-ink hover:underline"
      >
        edit
      </button>
      <Modal open={open} onClose={close} label={`Edit brand — ${brand.name}`} maxWidth="480px">
        <div className="rounded-[2px] border border-n200 bg-chalk p-4">
          <p className="mb-4 font-display text-base font-semibold text-ink">Edit brand</p>

          <div className="grid gap-3.5">
            <div>
              <label className={labelCls} htmlFor="eb-name">Brand name (required)</label>
              <input
                id="eb-name" type="text" value={name} onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="eb-notes">Notes</label>
              <input
                id="eb-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)}
                placeholder="optional" className={inputCls}
              />
            </div>
          </div>

          <ActionError error={error} />
          <div className="mt-4 flex gap-2.5">
            <button onClick={() => void save()} disabled={!canSave} className={btnEmberSm}>
              {busy ? "Saving…" : "Save changes"}
            </button>
            <button onClick={close} disabled={busy} className={btnGhostSm}>
              Cancel
            </button>
          </div>

          <div className="mt-5 border-t border-n200 pt-4">
            {brand.productCount > 0 ? (
              <p className="text-xs text-n600">
                <b className="num">{brand.productCount}</b> product{brand.productCount === 1 ? "" : "s"} still
                use this brand — reassign or delete {brand.productCount === 1 ? "it" : "them"} first before this
                brand can be deleted.
              </p>
            ) : !confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                disabled={delBusy}
                className="font-mono text-[11px] font-semibold uppercase tracking-wide text-bad underline-offset-2 hover:underline"
              >
                Delete brand
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-n600">Permanently delete this brand?</span>
                <button
                  onClick={() => void deleteBrand()}
                  disabled={delBusy}
                  className="inline-flex h-7 items-center rounded-[2px] border border-bad bg-chalk px-2 text-[12px] font-semibold text-bad hover:bg-bad-t disabled:text-n400"
                >
                  {delBusy ? "Deleting…" : "Confirm delete"}
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  disabled={delBusy}
                  className="font-mono text-[10px] uppercase text-n600 hover:text-ink"
                >
                  keep
                </button>
              </div>
            )}
            <ActionError error={delError} />
          </div>
          <AuditNote />
        </div>
      </Modal>
    </>
  );
}
