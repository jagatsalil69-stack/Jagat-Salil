import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Package,
  Search,
  Truck,
} from 'lucide-react';
import {
  AppRoute,
  PersistedOrder,
  ShipmentStageId,
  ShipmentTrackingRecord,
} from '../types/store';
import { formatCurrency } from '../utils/catalog';
import {
  SAMPLE_SHIPMENTS,
  SHIPMENT_STAGES,
  getStageMeta,
  normalizeOrderNumber,
  trackingRecordFromPersistedOrder,
} from '../utils/tracking';
import { PackageTrackingMap } from './PackageTrackingMap';

interface PackageTrackingViewProps {
  orders: PersistedOrder[];
  recentOrders: ShipmentTrackingRecord[];
  initialOrderNumber?: string;
  onNavigate: (route: AppRoute) => void;
}

export function PackageTrackingView({
  orders,
  recentOrders,
  initialOrderNumber,
  onNavigate,
}: PackageTrackingViewProps) {
  const allShipments = useMemo(() => {
    const map = new globalThis.Map<string, ShipmentTrackingRecord>();

    for (const sample of SAMPLE_SHIPMENTS) {
      map.set(normalizeOrderNumber(sample.orderNumber), sample);
    }
    for (const order of orders) {
      const converted = trackingRecordFromPersistedOrder(order);
      map.set(normalizeOrderNumber(converted.orderNumber), converted);
    }
    for (const recent of recentOrders) {
      map.set(normalizeOrderNumber(recent.orderNumber), recent);
    }

    // Put recent and user orders ahead of sample shipments
    const orderedKeys = [
      ...recentOrders.map((r) => normalizeOrderNumber(r.orderNumber)),
      ...orders.map((o) => normalizeOrderNumber(o.orderNumber)),
      ...SAMPLE_SHIPMENTS.map((s) => normalizeOrderNumber(s.orderNumber)),
    ];
    const seen = new Set<string>();
    const list: ShipmentTrackingRecord[] = [];
    for (const key of orderedKeys) {
      if (seen.has(key)) continue;
      seen.add(key);
      const item = map.get(key);
      if (item) list.push(item);
    }
    return list;
  }, [orders, recentOrders]);

  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>(() => {
    if (initialOrderNumber) {
      const norm = normalizeOrderNumber(initialOrderNumber);
      if (allShipments.some((s) => normalizeOrderNumber(s.orderNumber) === norm)) {
        return norm;
      }
    }
    return normalizeOrderNumber(
      allShipments[0]?.orderNumber ?? SAMPLE_SHIPMENTS[0].orderNumber
    );
  });

  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [stageOverrides, setStageOverrides] = useState<
    Record<string, ShipmentStageId>
  >({});

  useEffect(() => {
    if (initialOrderNumber) {
      const norm = normalizeOrderNumber(initialOrderNumber);
      if (allShipments.some((s) => normalizeOrderNumber(s.orderNumber) === norm)) {
        setSelectedOrderNumber(norm);
        setLookupError(null);
      }
    }
  }, [initialOrderNumber, allShipments]);

  const activeBaseShipment =
    allShipments.find(
      (s) => normalizeOrderNumber(s.orderNumber) === selectedOrderNumber
    ) ??
    allShipments[0] ??
    SAMPLE_SHIPMENTS[0];

  const activeStage =
    stageOverrides[normalizeOrderNumber(activeBaseShipment.orderNumber)] ??
    activeBaseShipment.stage;

  const activeShipment: ShipmentTrackingRecord = useMemo(
    () => ({
      ...activeBaseShipment,
      stage: activeStage,
    }),
    [activeBaseShipment, activeStage]
  );

  const stageMeta = getStageMeta(activeShipment.stage);
  const activeStageIndex = SHIPMENT_STAGES.findIndex(
    (s) => s.id === activeShipment.stage
  );

  const handleLookupSubmit = (event: FormEvent) => {
    event.preventDefault();
    const norm = normalizeOrderNumber(lookupInput);
    if (!norm) {
      setLookupError('Enter an order reference such as NW-8412.');
      return;
    }

    const found = allShipments.find(
      (s) =>
        normalizeOrderNumber(s.orderNumber) === norm ||
        normalizeOrderNumber(s.trackingCode) === norm
    );

    if (!found) {
      setLookupError(
        `No shipment found for "${lookupInput.trim()}". Select one of the available dispatches below or place an order to track it live.`
      );
      return;
    }

    setLookupError(null);
    setSelectedOrderNumber(normalizeOrderNumber(found.orderNumber));
    setLookupInput('');
  };

  return (
    <section
      aria-labelledby="package-tracking-heading"
      className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12 lg:py-12"
    >
      {/* Top Breadcrumb & Controls Row */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E5E5E2] pb-6 lg:flex-row lg:items-end">
        <div>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalog', gender: 'all' })}
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#555553] hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Collections</span>
          </button>

          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#666664]">
            White-Glove Courier Telemetry
          </p>
          <h1
            id="package-tracking-heading"
            className="mt-1 font-serif text-3xl font-normal text-[#111111] sm:text-4xl"
          >
            Track Your Package
          </h1>
        </div>

        {/* Order Lookup Form */}
        <form
          onSubmit={handleLookupSubmit}
          className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:min-w-[380px]"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666664]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => {
                setLookupInput(e.target.value);
                if (lookupError) setLookupError(null);
              }}
              aria-label="Order or AWB tracking number"
              placeholder="Order ID (e.g. NW-8412)"
              className="h-11 w-full border border-[#DCDCD8] bg-white pl-9 pr-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-11 bg-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29] whitespace-nowrap"
          >
            Locate Parcel
          </button>
        </form>
      </div>

      {lookupError && (
        <div
          role="alert"
          className="mt-4 border border-[#9B2C2C]/30 bg-[#FFF5F5] px-4 py-3 text-xs text-[#9B2C2C]"
        >
          {lookupError}
        </div>
      )}

      {/* Quick Shipment Selector Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-2 border border-[#E5E5E2] bg-white p-4">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#666664]">
          Active Shipments:
        </span>
        {allShipments.slice(0, 6).map((item) => {
          const norm = normalizeOrderNumber(item.orderNumber);
          const isSelected = norm === normalizeOrderNumber(activeShipment.orderNumber);
          return (
            <button
              key={item.orderNumber}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedOrderNumber(norm);
                setLookupError(null);
              }}
              className={`border px-3 py-1.5 text-xs font-medium tracking-[0.06em] transition-colors ${
                isSelected
                  ? 'border-[#111111] bg-[#111111] text-white'
                  : 'border-[#DCDCD8] bg-[#FAFAFA] text-[#444442] hover:border-[#111111] hover:text-[#111111]'
              }`}
            >
              #{item.orderNumber} · {item.destinationAddress.split(',').slice(-2, -1)[0]?.trim() || 'India'}
            </button>
          );
        })}
      </div>

      {/* Interactive 5-Stage Transit Progress Bar */}
      <div className="mt-6 border border-[#E5E5E2] bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111]">
                <Truck className="h-4 w-4" aria-hidden="true" />
                Order #{activeShipment.orderNumber}
              </span>
              <span className="border border-[#111111] bg-[#FAFAFA] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#111111]">
                {activeShipment.isCancelled ? 'Cancelled' : stageMeta.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#555553]">{stageMeta.description}</p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#666664]">
              Estimated Arrival
            </p>
            <p className="mt-0.5 text-sm font-medium text-[#111111]">
              {activeShipment.estimatedDelivery}
            </p>
          </div>
        </div>

        {/* Clickable Stage Stepper (syncs courier pin & 3D courier van) */}
        <div className="mt-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {SHIPMENT_STAGES.map((stage, idx) => {
              const reached = idx <= activeStageIndex;
              const isCurrent = stage.id === activeShipment.stage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() =>
                    setStageOverrides((prev) => ({
                      ...prev,
                      [normalizeOrderNumber(activeShipment.orderNumber)]:
                        stage.id,
                    }))
                  }
                  className={`flex flex-col items-start border p-3 text-left transition-colors ${
                    isCurrent
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : reached
                      ? 'border-[#111111]/40 bg-[#F5F5F3] text-[#111111]'
                      : 'border-[#E5E5E2] bg-white text-[#666664] hover:border-[#111111]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em]">
                    <span>0{idx + 1}</span>
                    {reached && (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </div>
                  <span className="mt-1.5 text-xs font-semibold">
                    {stage.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-[#666664]">
            Select any transit milestone above to inspect live courier coordinates along the Google Maps corridor.
          </p>
        </div>
      </div>

      {/* Main Google Maps Corridor */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
            Google Maps Live Route Corridor
          </h2>
          <span className="text-[11px] text-[#666664]">
            Routes SDK · Mumbai → Destination
          </span>
        </div>
        <PackageTrackingMap shipment={activeShipment} />
      </div>

      {/* Bottom Shipment Manifest Card */}
      <div className="mt-6 grid grid-cols-1 gap-6 border border-[#E5E5E2] bg-white p-6 sm:grid-cols-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#666664]">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Origin &amp; Destination</span>
          </p>
          <p className="mt-2 text-xs text-[#666664]">Dispatch Atelier</p>
          <p className="text-sm font-medium text-[#111111]">
            {activeShipment.originAddress}
          </p>
          <p className="mt-3 text-xs text-[#666664]">
            Recipient ({activeShipment.customerName})
          </p>
          <p className="text-sm font-medium text-[#111111]">
            {activeShipment.destinationAddress}
          </p>
        </div>

        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#666664]">
            <Package className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Garment Manifest ({activeShipment.totalItems})</span>
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-[#111111]">
            {activeShipment.itemsSummary.map((line, i) => (
              <li key={`${line}-${i}`} className="border-b border-[#F2F2F0] pb-1.5 last:border-b-0">
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-[#E5E5E2] pt-4 sm:border-t-0 sm:border-l sm:pl-6 sm:pt-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#666664]">
            Courier Credentials
          </p>
          <dl className="mt-2 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#666664]">Partner</dt>
              <dd className="font-medium text-[#111111]">
                {activeShipment.courierPartner}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666664]">Waybill (AWB)</dt>
              <dd className="font-mono font-medium text-[#111111]">
                {activeShipment.trackingCode}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#666664]">Dispatched Date</dt>
              <dd className="font-medium text-[#111111]">
                {activeShipment.placedAtLabel}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#E5E5E2] pt-2 text-sm font-semibold text-[#111111]">
              <dt>Insured Value</dt>
              <dd className="tabular-nums">
                {formatCurrency(activeShipment.totalAmount)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
