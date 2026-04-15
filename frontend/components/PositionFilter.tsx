"use client";

interface Props {
  positions: string[];
  active: string;
  onChange: (pos: string) => void;
}

export default function PositionFilter({ positions, active, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-1">
      {positions.map((pos) => (
        <button
          key={pos}
          onClick={() => onChange(pos)}
          className={`px-3 py-1 rounded text-sm font-mono font-semibold transition-colors ${
            pos === active
              ? "bg-blue-600 text-white"
              : "bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white"
          }`}
        >
          {pos}
        </button>
      ))}
    </div>
  );
}
