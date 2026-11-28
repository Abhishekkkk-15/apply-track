import { type ReactNode } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

interface PageContainerProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function PageContainer({ title, actions, children }: PageContainerProps) {
  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} />
        <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 p-6">
          {actions && <div className="mb-5 flex items-center justify-end gap-2">{actions}</div>}
          {children}
        </main>
      </div>
    </div>
  );
}
