import { Link, useLocation } from "react-router-dom";
import { Search, Download, Settings, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

const navLinks = [
  { to: "/", label: "搜索", icon: Search },
  { to: "/ranking", label: "榜单", icon: Trophy },
  { to: "/downloads", label: "下载", icon: Download },
  { to: "/settings", label: "设置", icon: Settings },
];

export default function Header() {
  const location = useLocation();

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="absolute inset-0 bg-app-70 backdrop-blur-xl border-b border-white/[0.06]" />
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between relative z-10">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl overflow-hidden border border-orange-500/20 group-hover:border-orange-500/40 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-orange-500/15">
            <img src="/favicon.svg" alt="MiniNovelTools" className="w-full h-full" />
          </div>
          <span className="font-serif text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-amber-400 to-yellow-400">
            MiniNovelTools
          </span>
        </Link>

        <nav className="flex items-center gap-1 bg-white/[0.02] rounded-2xl p-1.5 border border-white/[0.06]">
          {navLinks.map(({ to, label, icon: Icon }) => {
            const isActive = to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(to);

            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "relative flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300",
                  isActive
                    ? "text-white bg-gradient-to-r from-orange-500/10 to-amber-500/10 border border-orange-500/15 shadow-lg shadow-orange-500/5"
                    : "text-white/50 hover:text-white/80 hover:bg-white/[0.03]"
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
