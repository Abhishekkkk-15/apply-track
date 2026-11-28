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
import { useConfigureSheets } from "./api";

interface SheetsConfigModalProps {
  open: boolean;
  onClose: () => void;
}

export function SheetsConfigModal({ open, onClose }: SheetsConfigModalProps) {
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [worksheetName, setWorksheetName] = useState("Applications");
  const [autoSync, setAutoSync] = useState(true);
  const configure = useConfigureSheets();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await configure.mutateAsync({
      spreadsheet_id: spreadsheetId.trim(),
      worksheet_name: worksheetName.trim() || "Applications",
      auto_sync: autoSync,
    });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configure Google Sheets</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Spreadsheet ID *</label>
            <Input
              required
              placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
              value={spreadsheetId}
              onChange={(e) => setSpreadsheetId(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Worksheet Name</label>
            <Input
              required
              value={worksheetName}
              onChange={(e) => setWorksheetName(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={autoSync}
              onChange={(e) => setAutoSync(e.target.checked)}
            />
            Automatically sync application changes
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={configure.isPending}>
              {configure.isPending && <Spinner data-icon="inline-start" />}
              {configure.isPending ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
