"use client";

import { useState } from "react";

export interface Weights {
  [stat: string]: number;
}

interface Props {
  defaultWeights: Weights;
  onApply: (weights: Weights) => void;
}

export default function ScoringModal({ defaultWeights, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const [weights, setWeights] = useState<Weights>(defaultWeights);

  const handleChange = (stat: string, value: number) => {
    setWeights((prev) => ({ ...prev, [stat]: value }));
  };

  const handleApply = () => {
    onApply(weights);
    setOpen(false);
  };

  const handleReset = () => {
    setWeights(defaultWeights);
    onApply(defaultWeights);
  };

  const formatStat = (key: string) =>
    key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded text-sm transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        Scoring Settings
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-full max-w-sm shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold text-lg">Scoring Weights</h2>
              <button
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              {Object.entries(weights).map(([stat, val]) => (
                <div key={stat}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-300">{formatStat(stat)}</span>
                    <span className="text-blue-400 font-mono">{val.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min="-2"
                    max="2"
                    step="0.1"
                    value={val}
                    onChange={(e) => handleChange(stat, parseFloat(e.target.value))}
                    className="w-full accent-blue-500"
                  />
                </div>
              ))}
            </div>

            <div className="flex gap-2 mt-6">
              <button
                onClick={handleReset}
                className="flex-1 py-2 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm"
              >
                Reset
              </button>
              <button
                onClick={handleApply}
                className="flex-1 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
