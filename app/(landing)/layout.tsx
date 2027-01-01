import { Header } from "@/components/layout/Header";

export default function LandingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Header />
      <main id="main" className="min-h-0 flex-1 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
