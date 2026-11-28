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
import { Textarea } from "@/components/ui/textarea";
import { useCreateApplication } from "../applications/api";
import { useCreateJob } from "./api";

interface JobFormModalProps {
  open: boolean;
  onClose: () => void;
}

export function JobFormModal({ open, onClose }: JobFormModalProps) {
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [location, setLocation] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [description, setDescription] = useState("");
  const [markApplied, setMarkApplied] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const createJob = useCreateJob();
  const createApplication = useCreateApplication();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const job = await createJob.mutateAsync({
        title,
        company: companyName.trim()
          ? { name: companyName.trim(), website: companyWebsite.trim() || null }
          : undefined,
        location: location.trim() || null,
        job_url: jobUrl.trim() || null,
        description: description.trim() || null,
      });
      if (markApplied) {
        await createApplication.mutateAsync({ job_id: job.id, status: "applied" });
      }
      setTitle("");
      setCompanyName("");
      setCompanyWebsite("");
      setLocation("");
      setJobUrl("");
      setDescription("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save job");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Job</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {error && <p className="rounded bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <div>
            <label className="mb-1 block text-xs font-medium">Role Title *</label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Backend Engineer" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Company</label>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Corp" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Company Website</label>
              <Input value={companyWebsite} onChange={(e) => setCompanyWebsite(e.target.value)} placeholder="https://acme.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Location</label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Remote" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Job URL</label>
              <Input value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={markApplied}
              onChange={(e) => setMarkApplied(e.target.checked)}
            />
            Create application and mark as Applied
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={createJob.isPending || createApplication.isPending}>
              {(createJob.isPending || createApplication.isPending) && (
                <Spinner data-icon="inline-start" />
              )}
              {createJob.isPending ? "Saving..." : "Save Job"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
