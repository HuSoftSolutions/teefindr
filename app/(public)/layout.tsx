import SiteHeader from "@/app/_components/site-header";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="min-h-screen bg-[var(--tf-bg)]">{children}</div>
    </>
  );
}
