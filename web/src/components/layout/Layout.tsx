import Header from "@/components/layout/Header";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
  className?: string;
}

export default function Layout({ children, className }: LayoutProps) {
  return (
    <div className="min-h-screen bg-app text-white">
      <Header />
      <main className={cn("", className)}>{children}</main>
      <footer className="border-t border-white/[0.04] py-6 text-center text-xs text-white/20">
        MiniNovelTools · 多源聚合小说下载器
      </footer>
    </div>
  );
}
