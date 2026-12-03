import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useConfigureDocs } from "./api";

interface DocsConfigModalProps {
  open: boolean;
  onClose: () => void;
}

export function DocsConfigModal({ open, onClose }: DocsConfigModalProps) {
  const [docUrlOrId, setDocUrlOrId] = useState("");
  const configure = useConfigureDocs();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!docUrlOrId.trim()) return;
    await configure.mutateAsync({
      document_url_or_id: docUrlOrId.trim(),
    });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configure Base Google Doc</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Google Doc URL or Document ID *
            </label>
            <Input
              required
              placeholder="https://docs.google.com/document/d/.../edit"
              value={docUrlOrId}
              onChange={(e) => setDocUrlOrId(e.target.value)}
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              ApplyTrack clones this Google Doc per job application without altering your original
              file.
            </p>
          </div>
          {configure.isError && (
            <p className="text-xs text-stitch-red">
              {configure.error instanceof Error
                ? configure.error.message
                : "Could not access this Google Doc."}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={configure.isPending}>
              {configure.isPending && <Spinner data-icon="inline-start" />}
              {configure.isPending ? "Verifying..." : "Save Base Doc"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
