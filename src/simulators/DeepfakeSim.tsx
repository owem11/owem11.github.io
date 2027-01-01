import { useState } from 'react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';
import { BenchmarksView } from './deepfake/BenchmarksView';
import { MetricsView } from './deepfake/MetricsView';
import { PipelineView } from './deepfake/PipelineView';
import { ThesisView } from './deepfake/ThesisView';
import type { BranchMode, ScenarioId } from './deepfake/data';

type DeepfakeTab = 'pipeline' | 'metrics' | 'benchmarks' | 'thesis';

const TABS: Array<{ id: DeepfakeTab; label: string }> = [
  { id: 'pipeline', label: 'Live Pipeline' },
  { id: 'metrics', label: 'Metrics & Plots' },
  { id: 'benchmarks', label: 'Ablation & SOTA' },
  { id: 'thesis', label: 'Thesis & Setup' },
];

export default function DeepfakeSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const [activeTab, setActiveTab] = useState<DeepfakeTab>('pipeline');
  const [scenarioId, setScenarioId] = useState<ScenarioId>('rv_fa'); // Default: Half-Fake RV-FA
  const [branchMode, setBranchMode] = useState<BranchMode>('both');
  const [compressed, setCompressed] = useState(false);

  return (
    <div className="relative flex min-h-[380px] min-w-0 flex-1 select-none flex-col overflow-x-auto bg-white text-[#0F172A] lg:h-full lg:min-h-0 lg:overflow-hidden">
      {/* Compact Light Top Tab Bar */}
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 sm:px-4">
        <div
          className="flex h-full items-center gap-1"
          role="tablist"
          aria-label="Deepfake simulation views"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex h-full shrink-0 cursor-pointer items-center whitespace-nowrap px-2.5 font-mono text-[10.5px] font-semibold transition-colors sm:px-3 sm:text-[11px] ${
                  active ? 'text-[#0F172A]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute bottom-0 left-1 right-1 h-[2.5px] rounded-t-full bg-[#FF3358]" />
                )}
              </button>
            );
          })}
        </div>

        <span className="hidden shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 sm:inline-flex">
          FakeAVCeleb v1.2
        </span>
      </div>

      {activeTab === 'pipeline' && (
        <PipelineView
          simActive={simActive}
          scenarioId={scenarioId}
          onSelectScenario={setScenarioId}
          branchMode={branchMode}
          onSelectBranchMode={setBranchMode}
          compressed={compressed}
          onToggleCompressed={() => setCompressed((p) => !p)}
        />
      )}

      {activeTab === 'metrics' && <MetricsView />}
      {activeTab === 'benchmarks' && <BenchmarksView />}
      {activeTab === 'thesis' && <ThesisView />}
    </div>
  );
}
