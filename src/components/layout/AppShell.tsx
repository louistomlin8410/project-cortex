import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-dvh w-full overflow-hidden">
      <Sidebar />
      <main className="h-full pb-14 md:pb-0 md:pl-16">{children}</main>
    </div>
  );
}
