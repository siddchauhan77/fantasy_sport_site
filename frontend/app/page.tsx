import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center flex-1 px-4 py-24">
      {/* Hero */}
      <div className="text-center mb-16">
        <h1 className="text-5xl font-extrabold text-white tracking-tight mb-4">
          Fantasy<span className="text-blue-500">Edge</span>
        </h1>
        <p className="text-xl text-gray-400 max-w-lg mx-auto">
          Tier-based fantasy rankings for MLB &amp; NBA — with customizable
          scoring weights so you can rank for <em>your</em> league.
        </p>
      </div>

      {/* Sport cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-xl">
        <Link href="/mlb?position=SP" className="group">
          <div className="rounded-xl border border-gray-800 bg-gray-900 hover:border-blue-600 hover:bg-gray-800 transition-all p-8 text-center">
            <div className="text-6xl mb-4">⚾</div>
            <h2 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors">
              MLB
            </h2>
            <p className="text-sm text-gray-500">
              SP · RP · C · 1B · 2B · 3B · SS · OF
            </p>
            <div className="mt-6 inline-flex items-center gap-1.5 text-sm text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              View rankings
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </Link>

        <Link href="/nba?position=PG" className="group">
          <div className="rounded-xl border border-gray-800 bg-gray-900 hover:border-orange-500 hover:bg-gray-800 transition-all p-8 text-center">
            <div className="text-6xl mb-4">🏀</div>
            <h2 className="text-xl font-bold text-white mb-2 group-hover:text-orange-400 transition-colors">
              NBA
            </h2>
            <p className="text-sm text-gray-500">
              PG · SG · SF · PF · C
            </p>
            <div className="mt-6 inline-flex items-center gap-1.5 text-sm text-orange-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              View rankings
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </Link>
      </div>

      {/* Footer note */}
      <p className="mt-16 text-xs text-gray-600">
        Powered by ESPN stats · Re-rank in real-time with custom scoring weights
      </p>
    </div>
  );
}
