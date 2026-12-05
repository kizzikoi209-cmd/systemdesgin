import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { Maximize2, Moon, PanelLeftClose, PanelLeftOpen, PanelRightOpen, Play, Sun } from 'lucide-react';
import { ArchitectureCanvas } from './components/canvas/ArchitectureCanvas';
import { createCanvasTimelineController } from './components/canvas/canvasTimeline';
import { PlaybackBar } from './components/canvas/PlaybackBar';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { LegendModal } from './components/panels/LegendModal';
import { NodeInspector } from './components/panels/NodeInspector';
import { TechnicalExplorerPanel } from './components/panels/TechnicalExplorerPanel';
import { NamePredictionPanel } from './components/namePrediction/NamePredictionPanel';
import { FullAnimatedArchitectureStage } from './components/privacyArchitecture/FullAnimatedArchitectureStage';
import { SecureFormArchitectureStage } from './components/secureForm/SecureFormArchitectureStage';
import { EncryptionArchitectureStage } from './components/encryption/EncryptionArchitectureStage';
import { WhatsAppAutomationStage } from './components/whatsapp/WhatsAppAutomationStage';
import { SECTIONS_BY_ID } from './data/sections';
import { INITIAL_FIELD_CATALOG, type FieldCatalogItem } from './data/studioData';
import type {
  ArchNode,
  PathMode,
  ViewMode,
} from './types/architecture';

interface SectionPlaybackState {
  subflowId: string;
  pathMode: PathMode;
  stepIndex: number;
  isPlaying: boolean;
  isLooping: boolean;
  speed: number;
}

const DEFAULT_PLAYBACK: Omit<SectionPlaybackState, 'subflowId'> = {
  pathMode: 'happy',
  stepIndex: 0,
  isPlaying: true,
  isLooping: true,
  speed: 1,
};

const AUTO_EXPLORER_SECTIONS = new Set([
  'field-explorer',
  'live-collection',
  'ai-extraction',
  'validation-engine',
  'postgres-explorer',
  'ca-review',
  'error-recovery',
  'ops-dashboard',
  'name-prediction',
]);

export default function App() {
  const [activeSectionId, setActiveSectionId] = useState<string>('secure-form-architecture');
  const [viewMode, setViewMode] = useState<ViewMode>('simple');
  const [isDark, setIsDark] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [selectedNode, setSelectedNode] = useState<ArchNode | null>(null);
  const [showExplorer, setShowExplorer] = useState<boolean>(false);
  const [fieldCatalog, setFieldCatalog] = useState<FieldCatalogItem[]>(INITIAL_FIELD_CATALOG);

  const [fitTrigger, setFitTrigger] = useState<number>(0);
  const [zoomInTrigger, setZoomInTrigger] = useState<number>(0);
  const [zoomOutTrigger, setZoomOutTrigger] = useState<number>(0);
  const [resetLayoutTrigger, setResetLayoutTrigger] = useState<number>(0);
  const [hasMovedNodes, setHasMovedNodes] = useState<boolean>(false);
  const [followStep, setFollowStep] = useState<boolean>(true);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [whatsappMode, setWhatsappMode] = useState<'demo' | 'graph'>('demo');
  const [privacyMode, setPrivacyMode] = useState<'animated' | 'graph'>('animated');
  const [secureFormMode, setSecureFormMode] = useState<'animated' | 'graph'>('animated');
  const [encryptionMode, setEncryptionMode] = useState<'animated' | 'graph'>('animated');

  const timelineRef = useRef(createCanvasTimelineController());
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const scrubPctRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRouteRef = useRef<HTMLSpanElement | null>(null);

  const [playbackBySection, setPlaybackBySection] = useState<
    Record<string, SectionPlaybackState>
  >({});

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const activeSection =
    SECTIONS_BY_ID[activeSectionId] ?? SECTIONS_BY_ID['overview'];

  const currentSectionState: SectionPlaybackState = useMemo(() => {
    const existing = playbackBySection[activeSection.id];
    if (existing) return existing;
    return {
      ...DEFAULT_PLAYBACK,
      subflowId: activeSection.subflows?.[0]?.id ?? 'default',
    };
  }, [playbackBySection, activeSection]);

  const activeSubflow = useMemo(() => {
    if (!activeSection.subflows || activeSection.subflows.length === 0) {
      return null;
    }
    return (
      activeSection.subflows.find(
        (sf) => sf.id === currentSectionState.subflowId
      ) ?? activeSection.subflows[0]
    );
  }, [activeSection, currentSectionState.subflowId]);

  const nodes = activeSubflow ? activeSubflow.nodes : activeSection.nodes;
  const edges = activeSubflow ? activeSubflow.edges : activeSection.edges;
  const sectionKey = `${activeSection.id}::${activeSubflow?.id ?? 'default'}`;

  const steps = useMemo(() => {
    const source = activeSubflow ?? activeSection;
    return currentSectionState.pathMode === 'failure'
      ? source.failureSteps
      : source.happySteps;
  }, [activeSubflow, activeSection, currentSectionState.pathMode]);

  const safeStepIndex = Math.min(
    currentSectionState.stepIndex,
    Math.max(0, steps.length - 1)
  );
  const activeStep = steps[safeStepIndex] ?? steps[0];

  const { traversedNodeIds, traversedEdgeIds } = useMemo(() => {
    const nSet = new Set<string>();
    const eSet = new Set<string>();
    for (let i = 0; i <= safeStepIndex; i++) {
      const s = steps[i];
      if (!s) continue;
      s.activeNodeIds.forEach((id) => nSet.add(id));
      s.activeEdgeIds.forEach((id) => eSet.add(id));
    }
    return {
      traversedNodeIds: Array.from(nSet),
      traversedEdgeIds: Array.from(eSet),
    };
  }, [steps, safeStepIndex]);

  const updateCurrentState = useCallback(
    (updater: (prev: SectionPlaybackState) => SectionPlaybackState) => {
      setPlaybackBySection((prev) => {
        const current = prev[activeSection.id] ?? {
          ...DEFAULT_PLAYBACK,
          subflowId: activeSection.subflows?.[0]?.id ?? 'default',
        };
        return {
          ...prev,
          [activeSection.id]: updater(current),
        };
      });
    },
    [activeSection]
  );

  const handleStepComplete = useCallback(() => {
    updateCurrentState((prev) => {
      if (steps.length === 0) return prev;
      if (prev.stepIndex >= steps.length - 1) {
        if (prev.isLooping) {
          return { ...prev, stepIndex: 0 };
        }
        return { ...prev, isPlaying: false };
      }
      return { ...prev, stepIndex: prev.stepIndex + 1 };
    });
  }, [steps.length, updateCurrentState]);

  const handleScrubStep = useCallback((ratio: number) => {
    const tl = timelineRef.current;
    tl.manualOneShotUntil = 0;
    tl.elapsedMs = Math.max(0, Math.min(1, ratio)) * tl.durationMs;
  }, []);

  const handleSelectSection = useCallback((sectionId: string) => {
    setActiveSectionId(sectionId);
    setSelectedNode(null);
    setShowExplorer(AUTO_EXPLORER_SECTIONS.has(sectionId));
    if (sectionId === 'whatsapp-automation-sd') {
      setWhatsappMode('demo');
    }
    if (sectionId === 'privacy-onboarding') {
      setPrivacyMode('animated');
    }
    if (sectionId === 'secure-form-architecture') {
      setSecureFormMode('animated');
    }
    if (sectionId === 'encryption-architecture') {
      setEncryptionMode('animated');
    }
    setFitTrigger((c) => c + 1);
  }, []);

  const handleSelectSubflow = useCallback(
    (subflowId: string) => {
      setSelectedNode(null);
      updateCurrentState((prev) => ({
        ...prev,
        subflowId,
        stepIndex: 0,
        isPlaying: true,
      }));
      setFitTrigger((c) => c + 1);
    },
    [updateCurrentState]
  );

  const handleTogglePlay = useCallback(() => {
    updateCurrentState((prev) => {
      const restarting = !prev.isPlaying && prev.stepIndex >= steps.length - 1;
      return {
        ...prev,
        stepIndex: restarting ? 0 : prev.stepIndex,
        isPlaying: !prev.isPlaying,
      };
    });
  }, [steps.length, updateCurrentState]);

  const handleToggleLoop = useCallback(() => {
    updateCurrentState((prev) => ({ ...prev, isLooping: !prev.isLooping }));
  }, [updateCurrentState]);

  const handlePrev = useCallback(() => {
    updateCurrentState((prev) => ({
      ...prev,
      isPlaying: false,
      stepIndex: Math.max(0, prev.stepIndex - 1),
    }));
  }, [updateCurrentState]);

  const handleNext = useCallback(() => {
    updateCurrentState((prev) => ({
      ...prev,
      isPlaying: false,
      stepIndex: Math.min(steps.length - 1, prev.stepIndex + 1),
    }));
  }, [steps.length, updateCurrentState]);

  const handleRestart = useCallback(() => {
    timelineRef.current.elapsedMs = 0;
    timelineRef.current.stepAdvancing = false;
    setFollowStep(true);
    updateCurrentState((prev) => ({
      ...prev,
      stepIndex: 0,
      isPlaying: true,
    }));
  }, [updateCurrentState]);

  const handleSelectStep = useCallback(
    (index: number) => {
      updateCurrentState((prev) => ({
        ...prev,
        isPlaying: false,
        stepIndex: Math.max(0, Math.min(steps.length - 1, index)),
      }));
    },
    [steps.length, updateCurrentState]
  );

  const handleChangeSpeed = useCallback(
    (speed: number) => {
      updateCurrentState((prev) => ({ ...prev, speed }));
    },
    [updateCurrentState]
  );

  const handleChangePathMode = useCallback(
    (pathMode: PathMode) => {
      updateCurrentState((prev) => ({
        ...prev,
        pathMode,
        stepIndex: 0,
        isPlaying: true,
      }));
    },
    [updateCurrentState]
  );

  const handleJumpFromExplorer = useCallback(
    (stepIndex: number, pathMode?: PathMode) => {
      updateCurrentState((prev) => ({
        ...prev,
        pathMode: pathMode ?? prev.pathMode,
        stepIndex,
        isPlaying: false,
      }));
    },
    [updateCurrentState]
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-[#050505] dark:text-zinc-100">
      <TopBar
        onSelectSection={handleSelectSection}
        onOpenLegend={() => setLegendOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
      />

      <div className="flex-1 min-h-0 flex">
        <Sidebar
          activeSectionId={activeSection.id}
          onSelectSection={handleSelectSection}
          isOpenMobile={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          isCollapsedDesktop={sidebarCollapsed}
        />

        <main className="flex-1 min-w-0 flex flex-col">
          {/* Section Header & Mode Strip */}
          <div className="shrink-0 bg-white dark:bg-[#0A0A0C] border-b border-slate-200 dark:border-zinc-800 px-4 lg:px-5 py-2">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              <div className="min-w-0 flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSidebarCollapsed((prev) => !prev);
                    window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
                  }}
                  title={sidebarCollapsed ? 'Show section sidebar' : 'Expand canvas width'}
                  aria-label={sidebarCollapsed ? 'Show section sidebar' : 'Expand canvas width'}
                  className="hidden lg:flex mt-0.5 p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors shrink-0"
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="w-4 h-4" />
                  ) : (
                    <PanelLeftClose className="w-4 h-4" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                    <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                      Section {activeSection.letter}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSection.group}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-zinc-600 dark:text-zinc-300">DEMO MODE</span>
                    <span aria-hidden="true">·</span>
                    <span>Click any node to inspect · Drag to arrange</span>
                  </div>
                  <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100 leading-tight">
                    {activeSection.title}
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 max-w-4xl leading-snug mt-0.5">
                    {activeSubflow ? activeSubflow.shortDesc : activeSection.intro}
                  </p>
                  <p className="text-[11px] font-mono text-amber-700 dark:text-amber-400/90 mt-0.5">
                    {activeSection.epistemicNote}
                  </p>
                </div>
              </div>

              {/* Right Controls: Explorer Toggle + Simple/Technical + Light/Dark */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
                {activeSection.id === 'whatsapp-automation-sd' && whatsappMode === 'graph' ? (
                  <button
                    type="button"
                    onClick={() => setWhatsappMode('demo')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/60 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Animated Demo</span>
                  </button>
                ) : null}

                {activeSection.id === 'privacy-onboarding' && privacyMode === 'graph' ? (
                  <button
                    type="button"
                    onClick={() => setPrivacyMode('animated')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-500/60 bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Animated System Diagram</span>
                  </button>
                ) : null}

                {activeSection.id === 'secure-form-architecture' && secureFormMode === 'graph' ? (
                  <button
                    type="button"
                    onClick={() => setSecureFormMode('animated')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-500/60 bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Animated System Diagram</span>
                  </button>
                ) : null}

                {activeSection.id === 'encryption-architecture' && encryptionMode === 'graph' ? (
                  <button
                    type="button"
                    onClick={() => setEncryptionMode('animated')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-500/60 bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Animated System Diagram</span>
                  </button>
                ) : null}

                {!(
                  (activeSection.id === 'whatsapp-automation-sd' && whatsappMode === 'demo') ||
                  (activeSection.id === 'privacy-onboarding' && privacyMode === 'animated') ||
                  (activeSection.id === 'secure-form-architecture' && secureFormMode === 'animated') ||
                  (activeSection.id === 'encryption-architecture' && encryptionMode === 'animated')
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedNode) {
                        setSelectedNode(null);
                        setShowExplorer(true);
                      } else {
                        setShowExplorer((prev) => !prev);
                      }
                      window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
                    }}
                    title={
                      showExplorer && !selectedNode
                        ? 'Collapse side panel for full-canvas view'
                        : 'Open interactive side panel'
                    }
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      showExplorer && !selectedNode
                        ? 'border-zinc-500 bg-zinc-200 text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100'
                        : 'border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {showExplorer && !selectedNode ? (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Full Canvas</span>
                      </>
                    ) : (
                      <>
                        <PanelRightOpen className="w-3.5 h-3.5" />
                        <span>Open Side Panel</span>
                      </>
                    )}
                  </button>
                )}

                <div
                  role="group"
                  aria-label="Explanation mode"
                  className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('simple')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === 'simple'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    Simple Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('technical')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === 'technical'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-zinc-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                    }`}
                  >
                    Technical Mode
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsDark((prev) => !prev)}
                  aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-slate-500" />
                      <span>Dark</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {activeSection.subflows && activeSection.subflows.length > 0 && (
              <div className="mt-2 pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {activeSection.subflows.map((sf) => {
                  const isActiveSf = sf.id === (activeSubflow?.id ?? '');
                  return (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => handleSelectSubflow(sf.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isActiveSf
                          ? 'bg-zinc-900 text-white dark:bg-zinc-200 dark:text-zinc-950'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white dark:hover:bg-zinc-800'
                      }`}
                    >
                      {sf.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeSection.id === 'whatsapp-automation-sd' && whatsappMode === 'demo' ? (
            <WhatsAppAutomationStage
              viewMode={viewMode}
              onSwitchToGraph={() => {
                setWhatsappMode('graph');
                window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
              }}
            />
          ) : activeSection.id === 'privacy-onboarding' && privacyMode === 'animated' ? (
            <FullAnimatedArchitectureStage
              viewMode={viewMode}
              isDark={isDark}
              onSwitchToLegacyGraph={() => {
                setPrivacyMode('graph');
                window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
              }}
            />
          ) : activeSection.id === 'secure-form-architecture' && secureFormMode === 'animated' ? (
            <SecureFormArchitectureStage
              viewMode={viewMode}
              isDark={isDark}
              onSwitchToGraph={() => {
                setSecureFormMode('graph');
                window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
              }}
            />
          ) : activeSection.id === 'encryption-architecture' && encryptionMode === 'animated' ? (
            <EncryptionArchitectureStage
              viewMode={viewMode}
              isDark={isDark}
              onSwitchToGraph={() => {
                setEncryptionMode('graph');
                window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
              }}
            />
          ) : (
            <>
              {/* Primary Architecture Canvas + Right Contextual Drawer (Node Inspector OR Technical Explorer) */}
              <div className="flex-1 min-h-0 flex relative">
                <div className="flex-1 min-w-0 h-full">
                  <ReactFlowProvider>
                    <ArchitectureCanvas
                      sectionKey={sectionKey}
                      stepKey={`${currentSectionState.pathMode}-${activeStep?.id ?? safeStepIndex}`}
                      stepTitle={activeStep?.title ?? ''}
                      nodes={nodes}
                      edges={edges}
                      activeNodeIds={activeStep?.activeNodeIds ?? []}
                      activeEdgeIds={activeStep?.activeEdgeIds ?? []}
                      traversedNodeIds={traversedNodeIds}
                      traversedEdgeIds={traversedEdgeIds}
                      selectedNodeId={selectedNode?.id ?? null}
                      viewMode={viewMode}
                      isDark={isDark}
                      isPlaying={currentSectionState.isPlaying}
                      speed={currentSectionState.speed}
                      followStep={followStep}
                      fitTrigger={fitTrigger}
                      zoomInTrigger={zoomInTrigger}
                      zoomOutTrigger={zoomOutTrigger}
                      resetLayoutTrigger={resetLayoutTrigger}
                      timelineRef={timelineRef}
                      scrubFillRef={scrubFillRef}
                      scrubPctRef={scrubPctRef}
                      bubbleRouteRef={bubbleRouteRef}
                      onStepComplete={handleStepComplete}
                      onZoomPercentChange={setZoomPercent}
                      onSelectNode={setSelectedNode}
                      onNavigateSection={handleSelectSection}
                      onNodesMovedChange={setHasMovedNodes}
                      onDisableFollow={() => setFollowStep(false)}
                    />
                  </ReactFlowProvider>
                </div>

                {selectedNode ? (
                  <NodeInspector
                    node={selectedNode}
                    onClose={() => setSelectedNode(null)}
                    onNavigateSection={handleSelectSection}
                  />
                ) : showExplorer ? (
                  activeSection.id === 'name-prediction' ? (
                    <NamePredictionPanel
                      activeStepIndex={safeStepIndex}
                      pathMode={currentSectionState.pathMode}
                      onJumpToStep={handleJumpFromExplorer}
                      onNavigateSection={handleSelectSection}
                      onClose={() => {
                        setShowExplorer(false);
                        window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
                      }}
                    />
                  ) : (
                    <TechnicalExplorerPanel
                      sectionId={activeSection.id}
                      fieldCatalog={fieldCatalog}
                      onUpdateFieldCatalog={setFieldCatalog}
                      onJumpToCanvasStep={handleJumpFromExplorer}
                      onClose={() => {
                        setShowExplorer(false);
                        window.setTimeout(() => setFitTrigger((c) => c + 1), 60);
                      }}
                    />
                  )
                ) : null}
              </div>

              <PlaybackBar
                section={activeSection}
                steps={steps}
                currentStepIndex={safeStepIndex}
                isPlaying={currentSectionState.isPlaying}
                isLooping={currentSectionState.isLooping}
                followStep={followStep}
                speed={currentSectionState.speed}
                zoomPercent={zoomPercent}
                pathMode={currentSectionState.pathMode}
                viewMode={viewMode}
                hasMovedNodes={hasMovedNodes}
                successSummary={
                  activeSubflow
                    ? activeSubflow.successSummary
                    : activeSection.successSummary
                }
                failureSummary={
                  activeSubflow
                    ? activeSubflow.failureSummary
                    : activeSection.failureSummary
                }
                finalOutput={
                  activeSubflow ? activeSubflow.finalOutput : activeSection.finalOutput
                }
                scrubFillRef={scrubFillRef}
                scrubPctRef={scrubPctRef}
                bubbleRouteRef={bubbleRouteRef}
                onScrubStep={handleScrubStep}
                onTogglePlay={handleTogglePlay}
                onToggleLoop={handleToggleLoop}
                onToggleFollow={() => setFollowStep((prev) => !prev)}
                onPrev={handlePrev}
                onNext={handleNext}
                onRestart={handleRestart}
                onSelectStep={handleSelectStep}
                onChangeSpeed={handleChangeSpeed}
                onChangePathMode={handleChangePathMode}
                onFitView={() => {
                  setFollowStep(false);
                  setFitTrigger((c) => c + 1);
                }}
                onZoomIn={() => {
                  setFollowStep(false);
                  setZoomInTrigger((c) => c + 1);
                }}
                onZoomOut={() => {
                  setFollowStep(false);
                  setZoomOutTrigger((c) => c + 1);
                }}
                onResetLayout={() => setResetLayoutTrigger((c) => c + 1)}
              />
            </>
          )}
        </main>
      </div>

      <LegendModal open={legendOpen} onClose={() => setLegendOpen(false)} />
    </div>
  );
}
