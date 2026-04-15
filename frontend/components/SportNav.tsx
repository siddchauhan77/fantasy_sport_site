"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sports = [
  { label: "MLB", href: "/mlb", emoji: "⚾" },
  { label: "NBA", href: "/nba", emoji: "🏀" },
];

export default function SportNav() {
  const pathname = usePathname();

  return (
    <nav className="bg-gray-900 border-b border-gray-700">
      <div className="max-w-7xl mx-auto px-4 flex items-center h-14 gap-1">
        <Link href="/" className="text-white font-bold text-lg mr-6 tracking-tight">
          FantasyEdge
        </Link>
        {sports.map(({ label, href, emoji }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={`${href}?position=${label === "MLB" ? "SP" : "PG"}`}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                active
                  ? "bg-blue-600 text-white"
                  : "text-gray-400 hover:text-white hover:bg-gray-800"
              }`}
            >
              <span>{emoji}</span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
