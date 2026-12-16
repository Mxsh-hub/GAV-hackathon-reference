import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ImagePlus,
  LoaderCircle,
  Lock,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { useSutra } from '../context/SutraContext';
import { AgentStage, NegotiationState, VisionMode } from '../types/sutra';
import {
  ClusterLedgerSnapshot,
  BanknoteDenomination,
  BanknoteReferenceBox,
  PricingOracleResponse,
  sutraApi,
  VisionNormalizationResult,
} from '../services/sutraApi';

const NEGOTIATION_STEPS: { id: NegotiationState; label: string }[] = [
  { id: 'IDLE', label: 'Awaiting Dealer Offer' },
  { id: 'LOWBALL_BLOCKED', label: 'Lowball Guardrail Triggered' },
  { id: 'SWARM_QUOTED', label: 'Fair Quote & Swarm Calculated' },
  { id: 'AWAITING_CLUSTER_CAPACITY', label: 'Waiting for Partner SHG Capacity' },
  { id: 'AWAITING_LEADER_APPROVAL', label: 'Pending SHG Leader Approval' },
  { id: 'CONTRACT_LOCKED', label: 'Contract & UPI Escrow Locked' },
];

const AGENT_ENDPOINT_MAP: Record<AgentStage, string> = {
  vision: 'POST /api/v1/aiml/vision/calibrate',
  pricing: 'POST /api/v1/aiml/pricing/oracle',
  negotiator: 'POST /api/v1/aiml/negotiator/evaluate',
  swarm: 'GET /api/v1/db/shg/:clusterId/ledger',
};

export const AgentOrchestrationPage: React.FC = () => {
  const {
    crafts,
    activeCraft,
    activeCraftId,
    setActiveCraftId,
    activeAgentStage,
    setActiveAgentStage,
    visionMode,
    setVisionMode,
    compareSlider,
    setCompareSlider,
    rawMaterialCost,
    setRawMaterialCost,
    masterDays,
    setMasterDays,
    dailyFairWage,
    setDailyFairWage,
    includeHiddenLabor,
    setIncludeHiddenLabor,
    computedFloor,
    computedWholesale,
    computedRetail,
    masterLaborTotal,
    negotiationState,
    leaderDecision,
    agentActionError,
    isEvaluatingOffer,
    modelReview,
    proposal,
    sendDealerMessage,
    dispatchTermsToLeader,
    liveVisionOutput,
    backendMode,
    isNegotiating,
    setPage,
    ondcLastOrder,
  } = useSutra();
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [normalization, setNormalization] = useState<VisionNormalizationResult | null>(null);
  const [normalizing, setNormalizing] = useState(false);
  const [normalizationError, setNormalizationError] = useState<string | null>(null);
  const [referenceDenomination, setReferenceDenomination] = useState<BanknoteDenomination | 'auto'>('auto');
  const [referenceBox, setReferenceBox] = useState<BanknoteReferenceBox | null>(null);
  const [referencePreviewBox, setReferencePreviewBox] = useState<BanknoteReferenceBox | null>(null);
  const [markingReference, setMarkingReference] = useState(false);
  const visionViewportRef = useRef<HTMLDivElement | null>(null);
  const rawImageRef = useRef<HTMLImageElement | null>(null);
  const referenceDragStart = useRef<{
    imageX: number;
    imageY: number;
    previewX: number;
    previewY: number;
  } | null>(null);
  const [pricingResult, setPricingResult] = useState<PricingOracleResponse | null>(null);
  const [pricingStatus, setPricingStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [clusterSnapshot, setClusterSnapshot] = useState<ClusterLedgerSnapshot | null>(null);
  const [clusterStatus, setClusterStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [clusterError, setClusterError] = useState<string | null>(null);
  const requestId = useRef(0);
  const modeRequestId = useRef(0);
  const requestController = useRef<AbortController | null>(null);
  const sampleFiles = useRef(new Map<string, File>());

  useEffect(() => {
    return () => {
      if (uploadedImageUrl) URL.revokeObjectURL(uploadedImageUrl);
    };
  }, [uploadedImageUrl]);

  useEffect(() => {
    return () => requestController.current?.abort();
  }, []);

  useEffect(() => {
    let controller: AbortController | null = null;
    const timer = window.setTimeout(() => {
      controller = new AbortController();
      setPricingStatus('saving');
      setPricingError(null);
      void sutraApi
        .runPricingOracle(
          {
            orderId: `agent-${activeCraft.id}`,
            craftId: activeCraft.id,
            rawMaterialCost,
            masterDays,
            dailyFairWage,
            hiddenHouseholdLabor: activeCraft.pricing.hiddenHouseholdLabor,
            includeHiddenLabor,
            wholesaleMarginSpread:
              activeCraft.pricing.recommendedWholesale - activeCraft.pricing.walkAwayFloor,
            retailToWholesaleRatio:
              activeCraft.pricing.recommendedRetail / activeCraft.pricing.recommendedWholesale,
          },
          controller.signal
        )
        .then((result) => {
          setPricingResult(result);
          setPricingStatus('saved');
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          setPricingStatus('error');
          setPricingError(error instanceof Error ? error.message : 'Unable to save pricing inputs.');
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller?.abort();
    };
  }, [
    activeCraft,
    dailyFairWage,
    includeHiddenLabor,
    masterDays,
    rawMaterialCost,
  ]);

  useEffect(() => {
    if (activeAgentStage !== 'swarm') return;
    const controller = new AbortController();
    setClusterStatus('loading');
    setClusterError(null);
    void sutraApi
      .getClusterLedger(ondcLastOrder?.orderId ?? `agent-${activeCraft.id}`, controller.signal)
      .then((snapshot) => {
        setClusterSnapshot(snapshot);
        setClusterStatus('loaded');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setClusterStatus('error');
        setClusterError(error instanceof Error ? error.message : 'Unable to load persisted cluster data.');
      });
    return () => controller.abort();
  }, [
    activeAgentStage,
    activeCraft.id,
    leaderDecision,
    negotiationState,
    proposal.quantity,
    ondcLastOrder?.orderId,
  ]);

  const normalizeImage = async (
    file: File,
    mode: VisionMode,
    referenceBox?: BanknoteReferenceBox,
    denomination?: BanknoteDenomination
  ) => {
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    const currentRequestId = ++requestId.current;
    setNormalizing(true);
    setNormalizationError(null);
    setNormalization(null);

    try {
      const result = await sutraApi.normalizeVisionImage(
        file,
        mode,
        activeCraft.id,
        controller.signal,
        { referenceBox, referenceDenomination: denomination }
      );
      if (currentRequestId === requestId.current) {
        setNormalization(result);
        if (result.reference_box) {
          setReferenceBox(result.reference_box);
          setReferencePreviewBox(referenceBoxToPreview(result.reference_box));
        }
      }
    } catch (error) {
      if (
        currentRequestId === requestId.current &&
        !(error instanceof DOMException && error.name === 'AbortError')
      ) {
        setNormalizationError(
          error instanceof Error ? error.message : 'Unable to normalize this image.'
        );
      }
    } finally {
      if (currentRequestId === requestId.current) setNormalizing(false);
    }
  };

  const normalizeCurrentImage = async (
    mode: VisionMode,
    selectedDenomination: BanknoteDenomination | 'auto' = referenceDenomination
  ) => {
    const currentModeRequest = ++modeRequestId.current;
    requestController.current?.abort();
    requestId.current += 1;
    setNormalizing(true);
    setNormalization(null);
    setNormalizationError(null);
    const forcedDenomination = selectedDenomination === 'auto' ? undefined : selectedDenomination;
    if (uploadedImage) {
      await normalizeImage(uploadedImage, mode, referenceBox ?? undefined, forcedDenomination);
      return;
    }

    try {
      let sampleFile = sampleFiles.current.get(activeCraft.id);
      if (!sampleFile) {
        const response = await fetch(activeCraft.workshopImageUrl);
        if (!response.ok) throw new Error(`Unable to load sample image (${response.status})`);
        const blob = await response.blob();
        const extension = blob.type.split('/')[1] || 'jpg';
        sampleFile = new File([blob], `${activeCraft.id}-sample.${extension}`, {
          type: blob.type || 'image/jpeg',
        });
        sampleFiles.current.set(activeCraft.id, sampleFile);
      }
      if (currentModeRequest === modeRequestId.current) {
        await normalizeImage(
          sampleFile,
          mode,
          activeCraft.noteBox,
          forcedDenomination ?? '100'
        );
      }
    } catch (error) {
      if (currentModeRequest === modeRequestId.current) {
        console.error('[Sutra Vision] Unable to normalize the sample image:', error);
        setNormalizationError(
          error instanceof Error ? error.message : 'Unable to load the sample image.'
        );
        setNormalizing(false);
      }
    }
  };

  const selectImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNormalizationError('Choose an image file to continue.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setNormalizationError('Image must be 10 MB or smaller.');
      return;
    }
    modeRequestId.current += 1;
    requestController.current?.abort();
    setUploadedImage(file);
    setUploadedImageUrl(URL.createObjectURL(file));
    setReferenceBox(null);
    setReferencePreviewBox(null);
    setMarkingReference(false);
    setNormalization(null);
    void normalizeImage(
      file,
      visionMode,
      undefined,
      referenceDenomination === 'auto' ? undefined : referenceDenomination
    );
  };

  const getReferencePoint = (event: React.PointerEvent<HTMLDivElement>) => {
    const image = rawImageRef.current;
    const viewport = visionViewportRef.current;
    if (!image?.naturalWidth || !image.naturalHeight || !viewport) return null;
    const bounds = viewport.getBoundingClientRect();
    const scale = Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
    const renderedWidth = image.naturalWidth * scale;
    const renderedHeight = image.naturalHeight * scale;
    const imageLeft = bounds.left + (bounds.width - renderedWidth) / 2;
    const imageTop = bounds.top + (bounds.height - renderedHeight) / 2;
    const imageX = (event.clientX - imageLeft) / renderedWidth;
    const imageY = (event.clientY - imageTop) / renderedHeight;
    if (imageX < 0 || imageX > 1 || imageY < 0 || imageY > 1) return null;
    return {
      imageX,
      imageY,
      previewX: (event.clientX - bounds.left) / bounds.width,
      previewY: (event.clientY - bounds.top) / bounds.height,
    };
  };

  const referenceBoxToPreview = (box: BanknoteReferenceBox): BanknoteReferenceBox => {
    const image = rawImageRef.current;
    const viewport = visionViewportRef.current;
    if (!image?.naturalWidth || !image.naturalHeight || !viewport) return box;
    const bounds = viewport.getBoundingClientRect();
    const scale = Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight);
    const renderedWidth = image.naturalWidth * scale;
    const renderedHeight = image.naturalHeight * scale;
    const offsetX = (bounds.width - renderedWidth) / 2;
    const offsetY = (bounds.height - renderedHeight) / 2;
    return {
      left: (offsetX + renderedWidth * box.left / 100) * 100 / bounds.width,
      top: (offsetY + renderedHeight * box.top / 100) * 100 / bounds.height,
      width: renderedWidth * box.width / bounds.width,
      height: renderedHeight * box.height / bounds.height,
    };
  };

  const updateReferencePreview = (
    start: NonNullable<typeof referenceDragStart.current>,
    point: NonNullable<ReturnType<typeof getReferencePoint>>
  ) => {
    const left = Math.min(start.previewX, point.previewX);
    const top = Math.min(start.previewY, point.previewY);
    setReferencePreviewBox({
      left: left * 100,
      top: top * 100,
      width: Math.abs(start.previewX - point.previewX) * 100,
      height: Math.abs(start.previewY - point.previewY) * 100,
    });
  };

  const finishReferenceSelection = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = referenceDragStart.current;
    const point = getReferencePoint(event);
    referenceDragStart.current = null;
    if (!start || !point) return;
    const left = Math.min(start.imageX, point.imageX) * 100;
    const top = Math.min(start.imageY, point.imageY) * 100;
    const width = Math.abs(start.imageX - point.imageX) * 100;
    const height = Math.abs(start.imageY - point.imageY) * 100;
    if (width < 4 || height < 4) {
      setReferencePreviewBox(null);
      setNormalizationError('Mark the full banknote, not a small patch.');
      return;
    }
    const box = { left, top, width, height };
    setReferenceBox(box);
    updateReferencePreview(start, point);
    setMarkingReference(false);
    setNormalizationError(null);
    const sourceFile = uploadedImage ?? sampleFiles.current.get(activeCraft.id);
    if (sourceFile) {
      const forcedDenomination = referenceDenomination === 'auto'
        ? uploadedImage ? undefined : '100'
        : referenceDenomination;
      void normalizeImage(sourceFile, visionMode, box, forcedDenomination);
    }
  };

  const visionData = liveVisionOutput ?? activeCraft.vision;

  const stages: { id: AgentStage; num: string; title: string; summary: string }[] = [
    {
      id: 'vision',
      num: '01',
      title: 'Vision & GI',
      summary: normalization ? '518 × 518 · 0% generative edits' : 'Upload an image to begin',
    },
    {
      id: 'pricing',
      num: '02',
      title: 'Price Oracle',
      summary: `₹${computedWholesale.toLocaleString('en-IN')} wholesale`,
    },
    {
      id: 'negotiator',
      num: '03',
      title: 'Negotiator',
      summary: `Floor ₹${computedFloor.toLocaleString('en-IN')}`,
    },
    {
      id: 'swarm',
      num: '04',
      title: 'Cluster Swarm',
      summary: clusterSnapshot
        ? `${clusterSnapshot.order?.allocations.length ?? 0} persisted SHG household${clusterSnapshot.order?.allocations.length === 1 ? '' : 's'}`
        : 'Open stage to load persisted cluster data',
    },
  ];

  const rawMin = Math.round(activeCraft.pricing.rawMaterial * 0.5);
  const rawMax = Math.round(activeCraft.pricing.rawMaterial * 2);
  const maxPriceBar = Math.max(
    computedRetail,
    ...activeCraft.pricing.marketComps.map((c) => c.price)
  );
  const upliftPct = Math.round(
    ((computedWholesale - activeCraft.pricing.localTraderOffer) /
      activeCraft.pricing.localTraderOffer) *
      100
  );

  const activeNegIdx = NEGOTIATION_STEPS.findIndex((s) => s.id === negotiationState);
  const rawImageUrl = uploadedImageUrl || activeCraft.workshopImageUrl;
  const normalizedImageUrl = normalization?.normalized_url || rawImageUrl;
  const allocationUnitLabel = ondcLastOrder ? 'bags' : `${activeCraft.unitLabel}s`;
  const persistedAllocations = clusterSnapshot?.order?.allocations ?? [];
  const persistedQuantity = clusterSnapshot?.order?.quantity ?? proposal.quantity;
  const memberCapacity = clusterSnapshot?.members.length
    ? Math.max(...clusterSnapshot.members.map((member) => member.capacity_qty))
    : activeCraft.swarm.singleMemberWeeklyCapacity;

  // Cluster SVG coordinates
  const hubX = 180;
  const hubY = 115;
  const radius = 78;

  return (
    <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* Clean Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#17191C]">
            Multi-Agent Orchestration
          </h1>
          <p className="mt-1 text-sm text-[#5C6066]">
            Four focused stages turning raw SHG captures into protected wholesale orders.
          </p>
        </div>

        <div
          role="group"
          aria-label="Select craft cluster"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6] self-start md:self-auto max-w-full overflow-x-auto"
        >
          {crafts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCraftId(c.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                c.id === activeCraftId
                  ? 'bg-[#FFFFFF] text-[#17191C] shadow-xs'
                  : 'text-[#5C6066] hover:text-[#17191C]'
              }`}
            >
              {c.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Stage Horizontal Pipeline Bar */}
      <div
        role="tablist"
        aria-label="Orchestration agent stages"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {stages.map((st) => {
          const active = activeAgentStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveAgentStage(st.id)}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FFFFFF] border-[#1E3A5F] text-[#17191C]'
                  : 'bg-[#FFFFFF]/65 border-[#E2DFD7] text-[#5C6066] hover:bg-[#FFFFFF] hover:text-[#17191C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                <span className={active ? 'text-[#1E3A5F] font-semibold' : 'text-[#5C6066]'}>
                  {st.num}
                </span>
                {active && <span className="text-[#1E3A5F] font-medium">Selected</span>}
              </div>
              <div className="mt-1.5 font-display text-base font-semibold text-[#17191C]">
                {st.title}
              </div>
              <div className="mt-0.5 text-xs font-mono-tabular text-[#5C6066] truncate">
                {st.summary}
              </div>
            </button>
          );
        })}
      </div>

      {/* Single Clean Active Stage Canvas */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden">
        {/* STAGE 01: VISION & GI */}
        {activeAgentStage === 'vision' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: Visual Calibration Viewport */}
            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  01. Product Image Normalization
                </h2>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7]">
                  {(
                    [
                      { id: 'raw', label: 'Original' },
                      { id: 'opencv', label: 'OpenCV Contrast' },
                      { id: 'isolate', label: 'OpenCV Isolation' },
                    ] as { id: VisionMode; label: string }[]
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setVisionMode(mode.id);
                        void normalizeCurrentImage(mode.id);
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        visionMode === mode.id
                          ? 'bg-[#1E3A5F] text-white'
                          : 'text-[#5C6066] hover:text-[#17191C]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={visionViewportRef}
                className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#EFECE6] select-none"
              >
                <img
                  ref={rawImageRef}
                  src={rawImageUrl}
                  alt={uploadedImage ? `Uploaded ${uploadedImage.name}` : `${activeCraft.craftName} sample`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-contain"
                />

                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 0 0 ${Math.max(0, compareSlider)}%)` }}
                >
                  <img
                    src={normalizedImageUrl}
                    alt={`${visionMode} image result`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div
                  className="absolute inset-y-0 w-0.5 bg-[#1E3A5F] pointer-events-none"
                  style={{ left: `${compareSlider}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center shadow">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                </div>
                {referencePreviewBox && (
                  <div
                    className="absolute z-20 border-2 border-dashed border-amber-500 bg-amber-300/20 pointer-events-none"
                    style={{
                      left: `${referencePreviewBox.left}%`,
                      top: `${referencePreviewBox.top}%`,
                      width: `${referencePreviewBox.width}%`,
                      height: `${referencePreviewBox.height}%`,
                    }}
                  />
                )}
                {markingReference && (
                  <div
                    className="absolute inset-0 z-30 cursor-crosshair touch-none"
                    aria-label="Drag to mark the full banknote"
                    onPointerDown={(event) => {
                      const point = getReferencePoint(event);
                      if (!point) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      referenceDragStart.current = point;
                      setReferencePreviewBox({
                        left: point.previewX * 100,
                        top: point.previewY * 100,
                        width: 0,
                        height: 0,
                      });
                    }}
                    onPointerMove={(event) => {
                      const start = referenceDragStart.current;
                      const point = getReferencePoint(event);
                      if (start && point) updateReferencePreview(start, point);
                    }}
                    onPointerUp={finishReferenceSelection}
                    onPointerCancel={() => {
                      referenceDragStart.current = null;
                      setReferencePreviewBox(null);
                    }}
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  {uploadedImage ? 'Replace image' : 'Upload image'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={selectImage}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void normalizeCurrentImage(visionMode)}
                  disabled={normalizing}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-xs font-semibold disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {normalizing ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {uploadedImage ? 'Run again' : 'Normalize sample'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReferenceBox(null);
                    setReferencePreviewBox(null);
                    setMarkingReference((value) => !value);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    markingReference
                      ? 'bg-amber-100 border-amber-400 text-amber-900'
                      : 'bg-white border-[#E2DFD7] text-[#17191C] hover:bg-[#F7F6F2]'
                  }`}
                >
                  {markingReference ? 'Drag over the full note…' : referenceBox ? 'Redraw note area' : 'Mark note area'}
                </button>
                <span className="text-xs text-[#5C6066]">
                  {uploadedImage
                    ? `${uploadedImage.name} · ${(uploadedImage.size / 1024 / 1024).toFixed(2)} MB`
                    : 'Sample photo · includes a ₹100 reference note'}
                </span>
              </div>
              <p className="text-xs text-[#5C6066]">
                Include a full Indian banknote beside the product. Supported notes: ₹10, ₹20, ₹50, ₹100, ₹200, ₹500 and ₹2000. If detection is wrong, mark the note area and correct its denomination.
              </p>

              {normalizing && (
                <div className="flex items-center gap-2 text-xs text-[#1E3A5F]" role="status">
                  <LoaderCircle className="w-4 h-4 animate-spin" />
                  Uploading and processing with {visionMode === 'isolate' ? 'foreground isolation' : visionMode === 'opencv' ? 'OpenCV' : 'original mode'}…
                </div>
              )}
              {markingReference && (
                <p className="text-xs text-amber-800" role="status">
                  Drag a rectangle around the entire currency note; this region is used for color calibration.
                </p>
              )}
              {normalizationError && (
                <div className="flex items-center gap-2 text-xs text-[#B91C1C]" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {normalizationError}
                </div>
              )}
              {normalization && (
                <div className="flex items-start gap-2 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] p-3 text-xs text-[#166534]">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold">
                      Backend result · {normalization.width} × {normalization.height}px source
                    </p>
                    <p className="mt-0.5">
                      {normalization.clahe_applied ? 'Local contrast enhanced with CLAHE. ' : 'Contrast left unchanged. '}
                      {normalization.color_reference === 'inr_banknote'
                        ? `Color calibrated using the ₹${normalization.reference_denomination} note. Verify the suggested denomination below.`
                        : 'Original colors preserved.'}
                      {normalization.isolation_applied ? ' Foreground isolated with OpenCV GrabCut.' : ''}
                    </p>
                    <label className="mt-2 inline-flex items-center gap-2">
                      <span>Reference note</span>
                      <select
                        aria-label="Reference note denomination"
                        value={referenceDenomination}
                        onChange={(event) => {
                          const value = event.currentTarget.value as BanknoteDenomination | 'auto';
                          setReferenceDenomination(value);
                          void normalizeCurrentImage(visionMode, value);
                        }}
                        className="rounded border border-[#BBF7D0] bg-white px-2 py-1 text-[#17191C]"
                      >
                        <option value="auto">
                          Auto-detect{normalization.reference_denomination ? ` (₹${normalization.reference_denomination})` : ''}
                        </option>
                        {(['10', '20', '50', '100', '200', '500', '2000'] as BanknoteDenomination[]).map((denomination) => (
                          <option key={denomination} value={denomination}>₹{denomination}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <label
                  htmlFor="vision-split-slider"
                  className="text-xs text-[#5C6066] whitespace-nowrap"
                >
                  Split Compare
                </label>
                <input
                  id="vision-split-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={compareSlider}
                  onChange={(e) => setCompareSlider(Number(e.target.value))}
                  className="sutra-slider flex-1"
                />
                <span className="text-xs font-mono-tabular text-[#17191C] w-9 text-right">
                  {compareSlider}%
                </span>
              </div>
            </div>

            {/* Right: Processing Output & GI Provenance */}
            <div className="lg:col-span-5 p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#17191C]">Image Processing Output</h3>
                <dl className="mt-3 divide-y divide-[#E2DFD7] text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Source Dimensions</dt>
                    <dd className="font-mono-tabular font-medium text-[#17191C]">
                      {normalization ? `${normalization.width} × ${normalization.height}px` : 'Awaiting upload'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Normalized Canvas</dt>
                    <dd className="font-mono-tabular font-medium text-[#17191C]">
                      {normalization ? '518 × 518px' : '—'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Local Contrast</dt>
                    <dd className="font-mono-tabular text-[#17191C]">
                      {normalization?.clahe_applied ? 'CLAHE' : normalization ? 'Unchanged' : '—'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Foreground Isolation</dt>
                    <dd className="font-mono-tabular text-[#17191C]">
                      {normalization?.isolation_applied ? 'OpenCV GrabCut' : normalization ? 'Not run' : '—'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Generative Edit</dt>
                    <dd className="font-mono-tabular font-semibold text-[#15803D]">0.0% Locked</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#17191C]">
                  Dialect to GI Registry Terms
                </h3>
                <div className="mt-3 divide-y divide-[#E2DFD7]">
                  {visionData.provenanceTerms.map((term) => (
                    <div key={term.dialectTerm} className="py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#17191C]">
                          {term.dialectTerm}{' '}
                          <span className="font-normal text-[#5C6066]">({term.script})</span>
                        </span>
                        <span className="font-mono-tabular text-[#15803D]">{term.giRecord}</span>
                      </div>
                      <p className="text-xs text-[#5C6066]">{term.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 02: PRICE ORACLE */}
        {activeAgentStage === 'pricing' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: Bottom-Up True Cost Inputs */}
            <div className="lg:col-span-6 p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  02. True Cost Floor
                </h2>
                <span className="font-mono-tabular text-sm font-semibold text-[#1E3A5F]">
                  Floor ₹{computedFloor.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2 text-xs">
                {pricingStatus === 'saving' && (
                  <span className="text-[#1E3A5F]" role="status">Saving calculation to PostgreSQL…</span>
                )}
                {pricingStatus === 'saved' && pricingResult && (
                  <span className="text-[#166534]" role="status">
                    Persisted oracle · floor ₹{pricingResult.floor.toLocaleString('en-IN')} · wholesale ₹{pricingResult.wholesale.toLocaleString('en-IN')} · retail ₹{pricingResult.retail.toLocaleString('en-IN')}
                  </span>
                )}
                {pricingStatus === 'error' && (
                  <span className="text-[#B91C1C]" role="alert">
                    Price Oracle unavailable: {pricingError}
                  </span>
                )}
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="raw-material-slider" className="text-[#5C6066]">
                      {activeCraft.pricing.rawMaterialLabel}
                    </label>
                    <span className="font-mono-tabular font-semibold text-[#17191C]">
                      ₹{rawMaterialCost.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    id="raw-material-slider"
                    type="range"
                    min={rawMin}
                    max={rawMax}
                    step={20}
                    value={rawMaterialCost}
                    onChange={(e) => setRawMaterialCost(Number(e.target.value))}
                    className="sutra-slider w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="master-days-slider" className="text-[#5C6066]">
                        Craft Days
                      </label>
                      <span className="font-mono-tabular font-semibold text-[#17191C]">
                        {masterDays} days
                      </span>
                    </div>
                    <input
                      id="master-days-slider"
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={masterDays}
                      onChange={(e) => setMasterDays(Number(e.target.value))}
                      className="sutra-slider w-full"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="daily-wage-slider" className="text-[#5C6066]">
                        Daily Fair Wage
                      </label>
                      <span className="font-mono-tabular font-semibold text-[#17191C]">
                        ₹{dailyFairWage}
                      </span>
                    </div>
                    <input
                      id="daily-wage-slider"
                      type="range"
                      min={200}
                      max={900}
                      step={10}
                      value={dailyFairWage}
                      onChange={(e) => setDailyFairWage(Number(e.target.value))}
                      className="sutra-slider w-full"
                    />
                  </div>
                </div>

                <div className="flex justify-between text-xs pt-2 border-t border-[#E2DFD7] text-[#5C6066]">
                  <span>Artisan Workshop Labor</span>
                  <span className="font-mono-tabular font-medium text-[#17191C]">
                    ₹{masterLaborTotal.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Hidden Household Labor Toggle */}
                <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-[#17191C]">
                      Include Hidden Household Labor (+₹{activeCraft.pricing.hiddenHouseholdLabor})
                    </div>
                    <p className="text-xs text-[#5C6066] mt-0.5">
                      {activeCraft.pricing.hiddenHouseholdLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeHiddenLabor}
                    aria-label="Include hidden household labor"
                    onClick={() => setIncludeHiddenLabor(!includeHiddenLabor)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                      includeHiddenLabor ? 'bg-[#15803D]' : 'bg-[#D1CEC6]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 mt-0.5 rounded-full bg-white shadow transition-transform ${
                        includeHiddenLabor ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Right: 3-Tier Output & Market Comps */}
            <div className="lg:col-span-6 p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-semibold text-[#17191C]">Price Tiers</h3>
                  <span className="text-xs font-mono-tabular font-semibold text-[#15803D]">
                    +{upliftPct}% vs trader offer
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: 'Local Trader Offer (Blocked)',
                      val: activeCraft.pricing.localTraderOffer,
                      bar: '#B91C1C',
                      strike: true,
                    },
                    {
                      label: 'Walk-Away Cost Floor',
                      val: computedFloor,
                      bar: '#5C6066',
                      strike: false,
                    },
                    {
                      label: 'Recommended Wholesale',
                      val: computedWholesale,
                      bar: '#15803D',
                      strike: false,
                    },
                    {
                      label: 'Boutique Retail Benchmark',
                      val: computedRetail,
                      bar: '#1E3A5F',
                      strike: false,
                    },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={row.strike ? 'line-through text-[#5C6066]' : 'text-[#17191C]'}>
                          {row.label}
                        </span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            row.strike ? 'line-through text-[#B91C1C]' : 'text-[#17191C]'
                          }`}
                        >
                          ₹{row.val.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFECE6] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.min(100, Math.round((row.val / maxPriceBar) * 100))}%`,
                            backgroundColor: row.bar,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#17191C] mb-2">Market Comparables</h3>
                <table className="w-full text-left border-collapse text-xs">
                  <tbody className="divide-y divide-[#E2DFD7]">
                    {activeCraft.pricing.marketComps.map((comp) => (
                      <tr key={comp.platform}>
                        <td className="py-2 font-medium text-[#1E3A5F] whitespace-nowrap pr-3">
                          {comp.platform}
                        </td>
                        <td className="py-2 text-[#5C6066]">{comp.title}</td>
                        <td className="py-2 text-right font-mono-tabular font-semibold text-[#17191C] whitespace-nowrap">
                          ₹{comp.price.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 03: SHIELDED NEGOTIATOR */}
        {activeAgentStage === 'negotiator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: State Progression */}
            <div className="lg:col-span-6 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  03. Negotiation State
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[#1E3A5F]">
                  {isEvaluatingOffer && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                  {isEvaluatingOffer ? 'Evaluating offer…' : negotiationState}
                </span>
              </div>

              <ol className="space-y-2.5">
                {NEGOTIATION_STEPS.map((st, idx) => {
                  const isCurrent = st.id === negotiationState;
                  const isPassed = idx < activeNegIdx;
                  return (
                    <li
                      key={st.id}
                      className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-3 text-sm ${
                        isCurrent
                          ? 'bg-[#F7F6F2] border-[#1E3A5F] text-[#17191C] font-medium'
                          : isPassed
                          ? 'bg-[#FFFFFF] border-[#E2DFD7] text-[#15803D]'
                          : 'bg-[#FFFFFF] border-[#E2DFD7] text-[#5C6066]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono-tabular ${
                            isCurrent
                              ? 'bg-[#1E3A5F] text-white'
                              : isPassed
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#EFECE6] text-[#5C6066]'
                          }`}
                        >
                          {isPassed ? <Check className="w-3 h-3" /> : idx + 1}
                        </span>
                        <span>{st.label}</span>
                      </span>
                      {isCurrent && (
                        <span className="text-xs font-mono-tabular text-[#1E3A5F]">Current</span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right: Hard Guardrails & Live Actions */}
            <div className="lg:col-span-6 p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#17191C]">Active Guardrails</h3>
                <dl className="mt-3 divide-y divide-[#E2DFD7] text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066] inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#B91C1C]" />
                      Minimum Floor Price
                    </dt>
                    <dd className="font-mono-tabular font-semibold text-[#17191C]">
                      ₹{computedFloor.toLocaleString('en-IN')} / {activeCraft.unitLabel}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066]">Mandatory Material Advance</dt>
                    <dd className="font-mono-tabular font-semibold text-[#15803D]">
                      {activeCraft.swarm.advanceRequiredPercent}% UPI Escrow
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066]">Current Quoted Lot</dt>
                    <dd className="font-mono-tabular font-semibold text-[#17191C]">
                      {proposal.quantity} pcs @ ₹{proposal.unitPrice.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066]">Handmade Variance Clause</dt>
                    <dd className="font-mono-tabular text-[#17191C]">
                      {proposal.varianceAccepted ? 'Signed' : 'Pending'}
                    </dd>
                  </div>
                </dl>
              </div>

              {modelReview && (
                <div className={`rounded-lg border p-3 text-xs ${
                  modelReview.status === 'online'
                    ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                    : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                }`}>
                  <p className="font-semibold">
                    Offer review model · {modelReview.status === 'online' ? 'Connected' : 'Unavailable'}
                  </p>
                  <p className="mt-1">{modelReview.summary}</p>
                </div>
              )}
              {agentActionError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{agentActionError}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isEvaluatingOffer}
                  onClick={() =>
                    sendDealerMessage(
                      `Offer ₹${activeCraft.pricing.localTraderOffer} for ${activeCraft.defaultOrderQty} units in 10 days, no advance.`,
                      'lowball'
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  {isEvaluatingOffer ? 'Evaluating…' : 'Test Lowball Block'}
                </button>
                <button
                  type="button"
                  onClick={dispatchTermsToLeader}
                  disabled={negotiationState !== 'SWARM_QUOTED'}
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  Dispatch to SHG Leader
                </button>
                <button
                  type="button"
                  onClick={() => setPage('sandboxes')}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-xs font-medium cursor-pointer transition-colors"
                >
                  <span>View in WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 04: CLUSTER SWARM */}
        {activeAgentStage === 'swarm' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: Clean Minimal Cluster Hub SVG */}
            <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  04. SHG Cluster Split
                </h2>
                <p className="mt-1 text-xs text-[#5C6066]">
                  Active household capacity is up to {memberCapacity} pcs/week. Bulk orders automatically pool neighboring SHG homes into one pickup.
                </p>
                <p className="mt-2 text-xs text-[#5C6066]" role="status">
                  {clusterStatus === 'loading'
                    ? 'Loading persisted order, member capacity, and ledger…'
                    : clusterStatus === 'loaded'
                    ? `${clusterSnapshot?.members.length ?? 0} active members · ${clusterSnapshot?.ledger.length ?? 0} ledger entries`
                    : clusterStatus === 'error'
                    ? `Cluster data unavailable: ${clusterError}`
                    : 'Cluster data has not been loaded.'}
                </p>
              </div>

              <svg
                viewBox="0 0 360 230"
                className="w-full h-56"
                role="img"
                aria-label="Persisted SHG household cluster distribution map"
              >
                <circle
                  cx={hubX}
                  cy={hubY}
                  r={radius}
                  fill="none"
                  stroke="#E2DFD7"
                  strokeDasharray="4 4"
                />

                {persistedAllocations.map((alloc, i) => {
                  const angle =
                    persistedAllocations.length === 1
                      ? -Math.PI / 2
                      : -Math.PI / 2 + (i * 2 * Math.PI) / persistedAllocations.length;
                  const nx = hubX + Math.cos(angle) * radius;
                  const ny = hubY + Math.sin(angle) * radius;
                  const stroke = alloc.isPrimary ? '#1E3A5F' : '#15803D';

                  return (
                    <g key={alloc.makerQrId}>
                      <line
                        x1={hubX}
                        y1={hubY}
                        x2={nx}
                        y2={ny}
                        stroke={stroke}
                        strokeWidth={1.5}
                        strokeDasharray="3 3"
                      />
                      <circle cx={nx} cy={ny} r={18} fill="#FFFFFF" stroke={stroke} strokeWidth={2} />
                      <text
                        x={nx}
                        y={ny + 3}
                        textAnchor="middle"
                        fill="#17191C"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {alloc.units}
                      </text>
                      <text
                        x={nx}
                        y={ny + (ny > hubY ? 30 : -24)}
                        textAnchor="middle"
                        fill="#5C6066"
                        fontSize="9"
                        fontWeight="500"
                      >
                        {alloc.householdName.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}

                <circle cx={hubX} cy={hubY} r={28} fill="#1E3A5F" />
                <text
                  x={hubX}
                  y={hubY - 2}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {persistedQuantity} PCS
                </text>
                <text
                  x={hubX}
                  y={hubY + 10}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="7.5"
                >
                  1 PICKUP
                </text>
              </svg>
            </div>

            {/* Right: Clean Household Allocation Table */}
            <div className="lg:col-span-7 p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#17191C]">
                  Household Payout &amp; Maker QR Ledger
                </h3>
                <span className="text-xs font-mono-tabular text-[#15803D]">
                  {activeCraft.makerProceedsShare}% Direct to Makers
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2DFD7] text-[#5C6066]">
                      <th className="py-2 font-medium">SHG Household</th>
                      <th className="py-2 font-medium">Maker QR</th>
                      <th className="py-2 font-medium text-right">Units</th>
                      <th className="py-2 font-medium text-right">Direct Payout</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DFD7]">
                    {persistedAllocations.map((row) => (
                      <tr key={row.makerQrId} className="hover:bg-[#F7F6F2]">
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-[#17191C]">{row.householdName}</div>
                          <div className="text-[11px] text-[#5C6066]">{row.distance}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tabular text-[#5C6066]">
                          {row.makerQrId}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono-tabular font-medium text-[#17191C]">
                          {row.units} {allocationUnitLabel}
                        </td>
                        <td className="py-2.5 text-right font-mono-tabular font-semibold text-[#15803D]">
                          ₹{row.payoutInr.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                    {persistedAllocations.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#5C6066]">
                          {clusterStatus === 'loaded'
                            ? 'No persisted swarm proposal for this craft yet. Evaluate a dealer offer to create one.'
                            : 'Waiting for the backend cluster snapshot.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Quiet Single-Line Developer Endpoint Footer */}
        <div className="px-6 py-3 bg-[#F7F6F2] border-t border-[#E2DFD7] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#5C6066]">
            Open Endpoint:{' '}
            <code className="font-mono-tabular font-medium text-[#17191C]">
              {AGENT_ENDPOINT_MAP[activeAgentStage]}
            </code>
          </span>
          <span className="font-mono-tabular text-[11px] text-[#5C6066]">
            {isNegotiating
              ? 'Evaluating AI guardrail…'
              : backendMode === 'live'
              ? 'Live FastAPI + AI'
              : 'Offline Local Logic'}
          </span>
        </div>
      </section>
    </main>
  );
};
