import { useState, type ReactNode } from "react";
import { FadeIn } from "@/components/shared/MotionPrimitives";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { JobFormModal } from "@/features/jobs/JobFormModal";
import { Header } from "./Header";
import { BrandMark, Sidebar, SidebarNav } from "./Sidebar";

interface PageContainerProps {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function PageContainer({ actions, children }: PageContainerProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  return (
    <div className="relative flex min-h-screen overflow-x-clip bg-background text-foreground">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onAddApplication={() => setQuickAddOpen(true)}
        />
        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <FadeIn>
            {actions && (
              <div className="mb-5 flex flex-wrap items-center justify-end gap-2">{actions}</div>
            )}
            {children}
          </FadeIn>
        </main>
      </div>

      <Dialog open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>
              <BrandMark />
            </DialogTitle>
          </DialogHeader>
          <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
        </DialogContent>
      </Dialog>

      <JobFormModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}
