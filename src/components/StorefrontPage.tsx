import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { ONDC_BAG_IMAGE } from '../data/crafts';
import { useSutra } from '../context/SutraContext';
import {
  buildBecknCatalogJson,
  computeFairPriceFloor,
  evaluateCapacityAndSwarm,
  GOLDEN_SAMPLE_BAG_COST,
} from '../utils/ondcBridgeLogic';

export const StorefrontPage: React.FC = () => {
  const {
    activeCraft,
    ondcListingGenerated,
    generateOndcListing,
    ondcListingPrice,
    setOndcListingPrice,
    ondcFloorProtectedNotice,
    ondcCommittedUnits,
    setOndcCommittedUnits,
    ondcLastOrder,
    ondcBecknCatalog,
    backendMode,
    agentActionError,
    simulateOndcBulkOrder,
    resetOndcBridge,
    ondcCatalogItems,
    addOndcCatalogItem,
    updateOndcCatalogItem,
    removeOndcCatalogItem,
    ondcAvailableWomen,
    setOndcAvailableWomen,
    ondcMemberCapacities,
    updateOndcMemberCapacity,
    setPage,
    setActiveAgentStage,
  } = useSutra();

  const [showBecknJson, setShowBecknJson] = useState<boolean>(false);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);
  const [showAddItem, setShowAddItem] = useState<boolean>(false);
  const [newItemName, setNewItemName] = useState<string>('Handwoven Cotton Cushion Cover');
  const [newItemPrice, setNewItemPrice] = useState<number>(79);

  const fairPrice = useMemo(() => computeFairPriceFloor(GOLDEN_SAMPLE_BAG_COST), []);

  const capacityStatus = useMemo(
    () =>
      evaluateCapacityAndSwarm({
        shgWomenCount: ondcAvailableWomen,
        weeklyCapacityPerWoman: 12,
        committedUnits: ondcCommittedUnits,
        incomingOrderQty: 0,
        memberCapacities: ondcMemberCapacities,
      }),
    [ondcCommittedUnits, ondcAvailableWomen, ondcMemberCapacities]
  );

  const becknPayload = useMemo(
    () =>
      ondcBecknCatalog ??
      buildBecknCatalogJson({
        itemId: 'SHG-BAG-001',
        name: 'Handwoven SHG Cotton-Jute Tote Bag',
        shortDesc:
          'Handwoven natural cotton-jute tote with indigo border. Isolated Golden Sample (Engine 3), calibrated via ₹10 note.',
        dimensionsCm: '36 × 28 × 12 cm',
        priceInr: ondcListingPrice,
        floorInr: fairPrice.trueFloorInr,
        availableQty: Math.max(0, capacityStatus.singleShgCapacity - ondcCommittedUnits),
        shgName: activeCraft.personas.leader.location,
        cityCode: 'std:040',
        isPaused: capacityStatus.listingAutoPaused,
        catalogItems: ondcCatalogItems,
      }),
    [ondcListingPrice, fairPrice.trueFloorInr, capacityStatus, ondcCommittedUnits, activeCraft, ondcCatalogItems]
  );

  const becknJsonText = useMemo(() => JSON.stringify(becknPayload, null, 2), [becknPayload]);

  const handleCopyJson = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(becknJsonText);
    }
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1600);
  };

  return (
    <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-8">
      {/* Compact Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#5C6066]">
            SakhiFlow · ONDC / eSaras Seller Bridge
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#17191C]">
            ONDC Seller Bridge
          </h1>
          <p className="mt-1 text-sm text-[#5C6066]">
            1-click auto-cataloging, FairPrice floor lock, live demand intake, and automatic capacity sync.
          </p>
        </div>

        <div className="pt-4 border-t border-[#E2DFD7] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#17191C]">Sellable ONDC Items</h3>
              <p className="text-[10px] text-[#5C6066]">Add or remove items exposed to the catalog.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddItem((value) => !value)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2DFD7] bg-white text-[11px] font-semibold text-[#1E3A5F]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>

          {showAddItem && (
            <div className="grid grid-cols-[1fr_90px_auto] gap-2 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-2.5">
              <input
                value={newItemName}
                onChange={(event) => setNewItemName(event.target.value)}
                placeholder="Item name"
                className="rounded-md border border-[#E2DFD7] bg-white px-2 py-1.5 text-[11px]"
              />
              <input
                type="number"
                min={fairPrice.trueFloorInr}
                value={newItemPrice}
                onChange={(event) => setNewItemPrice(Number(event.target.value))}
                className="rounded-md border border-[#E2DFD7] bg-white px-2 py-1.5 text-[11px] font-mono-tabular"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newItemName.trim()) return;
                  addOndcCatalogItem({
                    name: newItemName.trim(),
                    shortDesc: 'Verified women-SHG handcraft listed through the ONDC bridge.',
                    dimensionsCm: 'Custom dimensions',
                    priceInr: Math.max(fairPrice.trueFloorInr, newItemPrice),
                    availableQty: 24,
                  });
                  setShowAddItem(false);
                }}
                className="rounded-md bg-[#1E3A5F] px-3 py-1.5 text-[11px] font-semibold text-white"
              >
                Save
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            {ondcCatalogItems.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-[1fr_70px_70px_auto] items-center gap-2 rounded-lg border border-[#E2DFD7] bg-white px-2.5 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-semibold text-[#17191C]">{item.name}</div>
                  <div className="font-mono-tabular text-[9px] text-[#5C6066]">{item.id}</div>
                </div>
                <input
                  type="number"
                  min={item.floorInr}
                  value={item.priceInr}
                  onChange={(event) =>
                    updateOndcCatalogItem(item.id, { priceInr: Number(event.target.value) })
                  }
                  aria-label={`Price for ${item.name}`}
                  className="w-full rounded-md border border-[#E2DFD7] px-1.5 py-1 text-[10px] font-mono-tabular"
                />
                <input
                  type="number"
                  min={0}
                  value={item.availableQty}
                  onChange={(event) =>
                    updateOndcCatalogItem(item.id, { availableQty: Number(event.target.value) })
                  }
                  aria-label={`Stock for ${item.name}`}
                  className="w-full rounded-md border border-[#E2DFD7] px-1.5 py-1 text-[10px] font-mono-tabular"
                />
                <button
                  type="button"
                  onClick={() => removeOndcCatalogItem(item.id)}
                  className="px-2 py-1 rounded-md text-[10px] font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2]"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <span
            className={`text-xs font-mono-tabular font-semibold ${
              capacityStatus.listingAutoPaused ? 'text-[#B91C1C]' : 'text-[#15803D]'
            }`}
          >
            {capacityStatus.listingAutoPaused
              ? 'Listing Auto-Paused (100% Load)'
              : `Listing Active (${capacityStatus.utilizationPercent}% Load)`}
          </span>
          <button
            type="button"
            onClick={resetOndcBridge}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#EFECE6] border border-[#E2DFD7] text-xs font-medium text-[#17191C] whitespace-nowrap cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Stock</span>
          </button>
        </div>
      </div>

      {/* Core 2-Column ONDC Bridge Panel (Jobs 1-4) */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
          {/* LEFT COLUMN: Job 1 (1-Click Auto-Cataloging) + Job 2 (FairPrice Floor Lock) */}
          <div className="lg:col-span-6 p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  01. Auto-Catalog &amp; FairPrice Lock
                </h2>
                <p className="text-xs text-[#5C6066]">
                  Engine 3 Golden Sample + ₹10 note dimensions + Engine 1 True Floor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  generateOndcListing();
                  setShowBecknJson(true);
                }}
                className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {ondcListingGenerated ? 'Regenerate Listing' : 'Generate ONDC Listing'}
              </button>
            </div>

            {/* Golden Sample Studio Preview */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-[#F7F6F2] border border-[#E2DFD7]">
                <img
                  src={ONDC_BAG_IMAGE}
                  alt="Isolated color-corrected Golden Sample SHG cotton-jute tote bag"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="sm:col-span-7 space-y-2">
                <div className="text-xs font-mono-tabular text-[#5C6066]">
                  SHG-BAG-001 · 36 × 28 × 12 cm (₹10 note)
                </div>
                <h3 className="font-display text-base font-semibold text-[#17191C]">
                  Handwoven SHG Cotton-Jute Tote Bag
                </h3>
                <p className="text-xs text-[#5C6066] leading-relaxed">
                  Background removed, D65 color-corrected, and AI-translated for ONDC &amp; eSaras.
                </p>
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {ondcListingGenerated ? 'ONDC Listing Ready' : 'Ready to Auto-Catalog'}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-lg font-semibold text-[#17191C]">
                    ₹{ondcListingPrice}
                  </span>
                </div>
              </div>
            </div>

            {/* Job 2: FairPrice Floor Protection (Engine 1) */}
            <div className="pt-4 border-t border-[#E2DFD7] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17191C]">
                  <Lock className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>FairPrice Floor Lock (Engine 1)</span>
                </div>

                {/* Price Stepper that strictly refuses dropping below ₹79 */}
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Test price below floor"
                    onClick={() => setOndcListingPrice(ondcListingPrice - 5)}
                    className="w-7 h-7 rounded-md bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E2DFD7] flex items-center justify-center text-[#17191C] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-12 text-center font-mono-tabular text-xs font-semibold text-[#17191C]">
                    ₹{ondcListingPrice}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase listing price"
                    onClick={() => setOndcListingPrice(ondcListingPrice + 5)}
                    className="w-7 h-7 rounded-md bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E2DFD7] flex items-center justify-center text-[#17191C] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {ondcFloorProtectedNotice && (
                <p className="text-xs font-medium text-[#B91C1C]">
                  Blocked below-cost price: ONDC listing is hard-locked at ₹{fairPrice.trueFloorInr} True Floor.
                </p>
              )}

              <dl className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono-tabular">
                <div className="p-2 rounded-lg bg-[#F7F6F2]">
                  <dt className="font-sans text-[10px] text-[#5C6066]">Materials</dt>
                  <dd className="font-semibold text-[#17191C]">₹{fairPrice.materialsInr}</dd>
                </div>
                <div className="p-2 rounded-lg bg-[#F7F6F2]">
                  <dt className="font-sans text-[10px] text-[#5C6066]">8% Waste</dt>
                  <dd className="font-semibold text-[#17191C]">₹{fairPrice.wasteInr}</dd>
                </div>
                <div className="p-2 rounded-lg bg-[#F7F6F2]">
                  <dt className="font-sans text-[10px] text-[#5C6066]">Fair Wage</dt>
                  <dd className="font-semibold text-[#17191C]">₹{fairPrice.fairWageInr}</dd>
                </div>
                <div className="p-2 rounded-lg bg-[#F7F6F2]">
                  <dt className="font-sans text-[10px] text-[#5C6066]">Shipping</dt>
                  <dd className="font-semibold text-[#17191C]">₹{fairPrice.shippingInr}</dd>
                </div>
                <div className="p-2 rounded-lg bg-[#F7F6F2] col-span-2 sm:col-span-1">
                  <dt className="font-sans text-[10px] text-[#5C6066]">6% Leader</dt>
                  <dd className="font-semibold text-[#15803D]">₹{fairPrice.leaderFeeInr}</dd>
                </div>
              </dl>

              {/* Beckn JSON Preview Toggle */}
              <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowBecknJson((v) => !v)}
                  className="text-[#1E3A5F] font-medium hover:underline cursor-pointer"
                >
                  {showBecknJson
                    ? 'Hide Beckn JSON Preview'
                    : 'Show Beckn JSON Preview (ONDC / eSaras)'}
                </button>

                {showBecknJson && (
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1 text-[#5C6066] hover:text-[#17191C] cursor-pointer"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {showBecknJson && (
                <pre
                  data-testid="beckn-json-preview"
                  className="max-h-48 overflow-auto sutra-scroll p-3 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] text-[11px] font-mono-tabular text-[#17191C]"
                >
                  {becknJsonText}
                </pre>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Job 3 (Live Demand Intake -> Cluster Swarm) + Job 4 (Auto-Stock Capacity Sync) */}
          <div className="lg:col-span-6 p-6 flex flex-col gap-6">
            {/* Job 4: Auto-Stock / Capacity Sync */}
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  02. Demand Intake &amp; Auto-Capacity Sync
                </h2>
                <p className="text-xs text-[#5C6066]">
                  Auto-pauses ONDC stock at 100% of the available women’s member-level capacity; overflows route to Cluster Swarm.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#17191C]">Available Women Workers</div>
                    <div className="text-[10px] text-[#5C6066]">Set count and individual weekly bag capacity.</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Remove available woman"
                      onClick={() => setOndcAvailableWomen(Math.max(0, ondcAvailableWomen - 1))}
                      className="w-7 h-7 rounded-md border border-[#E2DFD7] bg-white flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono-tabular text-xs font-bold">{ondcAvailableWomen}</span>
                    <button
                      type="button"
                      aria-label="Add available woman"
                      onClick={() => setOndcAvailableWomen(Math.min(100, ondcAvailableWomen + 1))}
                      className="w-7 h-7 rounded-md border border-[#E2DFD7] bg-white flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-36 overflow-y-auto sutra-scroll space-y-1.5">
                  {ondcMemberCapacities.map((member) => (
                    <div
                      key={member.id}
                      className="grid grid-cols-[1fr_1fr_auto] items-center gap-2 rounded-lg bg-white border border-[#E2DFD7] px-2.5 py-2"
                    >
                      <span className="text-[11px] font-semibold text-[#17191C]">{member.name}</span>
                      <label className="text-[10px] text-[#5C6066] flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={500}
                          value={member.weeklyCapacity}
                          onChange={(event) =>
                            updateOndcMemberCapacity(member.id, {
                              weeklyCapacity: Number(event.target.value),
                            })
                          }
                          className="w-16 rounded-md border border-[#E2DFD7] px-1.5 py-1 font-mono-tabular text-[11px]"
                        />
                        bags/wk
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateOndcMemberCapacity(member.id, { available: !member.available })
                        }
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold border ${
                          member.available
                            ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                            : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#5C6066]'
                        }`}
                      >
                        {member.available ? 'Available' : 'Unavailable'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 p-4 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#17191C]">
                    Single-SHG Workload ({ondcAvailableWomen} Women · {capacityStatus.singleShgCapacity} bags/wk)
                  </span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      capacityStatus.listingAutoPaused ? 'text-[#B91C1C]' : 'text-[#15803D]'
                    }`}
                  >
                    {capacityStatus.utilizationPercent}%
                  </span>
                </div>

                <div className="h-2.5 rounded-full bg-[#E2DFD7] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${capacityStatus.utilizationPercent}%`,
                      backgroundColor: capacityStatus.listingAutoPaused ? '#B91C1C' : '#15803D',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <label htmlFor="shg-load-slider" className="text-[11px] text-[#5C6066]">
                    Committed Load ({ondcCommittedUnits} bags)
                  </label>
                  <input
                    id="shg-load-slider"
                    type="range"
                    min={0}
                    max={Math.max(1, capacityStatus.singleShgCapacity * 2)}
                    step={1}
                    value={Math.min(capacityStatus.singleShgCapacity * 2, ondcCommittedUnits)}
                    onChange={(e) => setOndcCommittedUnits(Number(e.target.value))}
                    className="sutra-slider w-40"
                  />
                </div>

                <div className="pt-2 border-t border-[#E2DFD7] flex items-center justify-between text-xs">
                  <span className="text-[#5C6066]">ONDC Storefront Availability</span>
                  <span
                    className={`font-semibold ${
                      capacityStatus.listingAutoPaused ? 'text-[#B91C1C]' : 'text-[#15803D]'
                    }`}
                  >
                    {capacityStatus.listingAutoPaused
                      ? 'Auto-Paused — Overbooking Blocked'
                      : `${Math.max(0, capacityStatus.singleShgCapacity - ondcCommittedUnits)} bags open`}
                  </span>
                </div>
              </div>
            </div>

            {/* Job 3: Killer Moment — Simulate Incoming ONDC Bulk Order */}
            <div className="space-y-3 pt-4 border-t border-[#E2DFD7]">
              <div className="text-xs font-semibold text-[#17191C]">
                Live SakhiFlow Demand Trigger
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => simulateOndcBulkOrder(500)}
                  className="flex-1 min-w-[230px] py-2.5 px-4 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  Simulate Incoming ONDC Bulk Order (500 Bags)
                </button>
                <button
                  type="button"
                  onClick={() => simulateOndcBulkOrder(40)}
                  className="py-2.5 px-3.5 rounded-lg bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                >
                  Test 40-Bag Single SHG
                </button>
              </div>

              {agentActionError && (
                <p className="text-xs text-[#B91C1C]" role="alert">
                  {agentActionError}
                </p>
              )}

              {ondcLastOrder && (
                <div
                  data-testid="ondc-order-receipt"
                  className="p-4 rounded-lg bg-[#F7F6F2] border border-[#1E3A5F]/30 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1E3A5F]">
                      {ondcLastOrder.orderId} · Fired into SakhiFlow
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#15803D]">
                      ₹{ondcLastOrder.totalInr.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <dl className="grid grid-cols-3 gap-2 text-xs font-mono-tabular">
                    <div>
                      <dt className="font-sans text-[10px] text-[#5C6066]">Volume</dt>
                      <dd className="font-semibold text-[#17191C]">{ondcLastOrder.quantity} bags</dd>
                    </div>
                    <div>
                      <dt className="font-sans text-[10px] text-[#5C6066]">Routing</dt>
                      <dd className="font-semibold text-[#1E3A5F]">
                        {ondcLastOrder.routingMode === 'CLUSTER_SWARM'
                          ? `Swarm (${ondcLastOrder.shgsRequired} SHGs)`
                          : 'Single SHG'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-sans text-[10px] text-[#5C6066]">Stock Sync</dt>
                      <dd
                        className={`font-semibold ${
                          ondcLastOrder.autoPaused ? 'text-[#B91C1C]' : 'text-[#15803D]'
                        }`}
                      >
                        {ondcLastOrder.autoPaused ? 'Auto-Paused' : 'Active'}
                      </dd>
                    </div>
                  </dl>

                  {ondcLastOrder.allocationStatus === 'AWAITING_PEER_CAPACITY' && (
                    <p
                      className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]"
                      role="status"
                    >
                      Order accepted into Cluster Swarm; waiting for partner SHG capacity before
                      household assignments and leader approval.
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPage('sandboxes')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-medium cursor-pointer"
                    >
                      <span>Open in WhatsApp Sandboxes</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAgentStage('swarm');
                        setPage('orchestration');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FFFFFF] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-xs font-medium cursor-pointer"
                    >
                      <span>Inspect Cluster Swarm</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Open Endpoint Strip */}
        <div className="px-6 py-3 bg-[#F7F6F2] border-t border-[#E2DFD7] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#5C6066]">
            Open Bridge Hooks:{' '}
            <code className="font-mono-tabular text-[#17191C]">POST /api/v1/ondc/catalog/generate</code>
            <span aria-hidden="true"> · </span>
            <code className="font-mono-tabular text-[#17191C]">POST /api/v1/ondc/orders/intake</code>
          </span>
          <span className="font-mono-tabular text-[11px] font-medium text-[#5C6066]">
            Mode: {backendMode === 'live' ? 'Live FastAPI' : 'Offline Fallback'}
          </span>
        </div>
      </section>
    </main>
  );
};
