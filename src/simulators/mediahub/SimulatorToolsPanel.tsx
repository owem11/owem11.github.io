import { EyeOff, RefreshCw, Zap } from 'lucide-react';
import type { MediaHubTheme } from './theme';

interface SimulatorToolsPanelProps {
  theme: MediaHubTheme;
  routeLabel: string;
  fcmStatus: 'Cached' | 'Delivered';
  apiLatency: number;
  syncing: boolean;
  incognitoMode: boolean;
  onTestPush: () => void;
  onSync: () => void;
  onToggleIncognito: () => void;
}

export function SimulatorToolsPanel({
  theme,
  routeLabel,
  fcmStatus,
  apiLatency,
  syncing,
  incognitoMode,
  onTestPush,
  onSync,
  onToggleIncognito,
}: SimulatorToolsPanelProps) {
  return (
    <aside
      aria-label="Simulator Tools and Telemetry"
      className={`w-full max-w-[320px] shrink-0 rounded-xl border p-3.5 transition-colors duration-200 lg:w-[270px] xl:w-[295px] ${theme.panelBg} ${theme.panelBorder}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className={`text-xs font-semibold ${theme.text}`}>Simulator Tools</h4>
        <span className={`truncate font-mono text-[10.5px] ${theme.muted}`}>
          {routeLabel}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          onClick={onTestPush}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-medium transition-colors duration-200 ${theme.controlBg} ${theme.controlBorder} ${theme.controlText} ${theme.controlHover}`}
        >
          <Zap className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
          <span>Test Push Notification</span>
        </button>

        <button
          type="button"
          onClick={onSync}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-medium transition-colors duration-200 ${theme.controlBg} ${theme.controlBorder} ${theme.controlText} ${theme.controlHover}`}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 ${theme.accentText} ${syncing ? 'animate-spin' : ''}`}
          />
          <span>Sync Letterboxd</span>
        </button>

        <button
          type="button"
          onClick={onToggleIncognito}
          aria-pressed={incognitoMode}
          className={`inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-medium transition-colors duration-200 ${
            incognitoMode
              ? theme.isDark
                ? 'border-[#B8B5E8]/40 bg-[#323045] text-[#C4C1F5]'
                : 'border-[#544F9E]/40 bg-[#E4E1F9] text-[#2F2A6B]'
              : `${theme.controlBg} ${theme.controlBorder} ${theme.controlText} ${theme.controlHover}`
          }`}
        >
          <EyeOff className="h-3.5 w-3.5 shrink-0" />
          <span>Incognito Mode</span>
        </button>
      </div>

      <div
        className={`mt-3 space-y-1.5 border-t pt-2.5 font-mono text-[11px] ${theme.panelBorder} ${theme.muted}`}
      >
        <div className="flex items-center justify-between gap-2">
          <span>Database:</span>
          <span className={theme.text}>Supabase (Demo)</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>FCM Token:</span>
          <span className={fcmStatus === 'Delivered' ? 'text-[#22C55E] font-semibold' : theme.text}>
            {fcmStatus}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Cache:</span>
          <span className={theme.text}>48.2 MB</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>API Latency:</span>
          <span className={theme.text}>{apiLatency} ms</span>
        </div>
      </div>

      <p className={`mt-3 text-[11px] leading-snug ${theme.muted}`}>
        Use the phone screen to navigate all 8 views.
      </p>
    </aside>
  );
}
