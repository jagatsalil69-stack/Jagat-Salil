import {
  OrderConfirmation,
  PersistedOrder,
  ShipmentStageId,
  ShipmentTrackingRecord,
} from '../types/store';

export const ATELIER_ORIGIN_ADDRESS =
  '14 Linking Road, Bandra West, Mumbai, Maharashtra 400050, India';

export interface ShipmentStageMeta {
  id: ShipmentStageId;
  label: string;
  shortLabel: string;
  description: string;
  progress: number;
}

export const SHIPMENT_STAGES: ShipmentStageMeta[] = [
  {
    id: 'packed',
    label: 'Atelier Packed',
    shortLabel: 'Packed',
    description:
      'Garments pressed, wrapped in acid-free tissue, and sealed at Bandra Atelier.',
    progress: 0.06,
  },
  {
    id: 'in_transit',
    label: 'Express Linehaul',
    shortLabel: 'In Transit',
    description:
      'Departed Mumbai hub via climate-controlled express fashion corridor.',
    progress: 0.44,
  },
  {
    id: 'local_hub',
    label: 'City Sort Facility',
    shortLabel: 'City Hub',
    description:
      'Cleared regional inspection and assigned to destination city dispatch.',
    progress: 0.72,
  },
  {
    id: 'out_for_delivery',
    label: 'Out for Delivery',
    shortLabel: 'Courier En Route',
    description:
      'White-glove courier is approaching your delivery address.',
    progress: 0.9,
  },
  {
    id: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    description:
      'Signed and handed over at the delivery address.',
    progress: 1.0,
  },
];

export const SAMPLE_SHIPMENTS: ShipmentTrackingRecord[] = [
  {
    orderNumber: 'NW-8412',
    customerName: 'Aanya Kapoor',
    originAddress: ATELIER_ORIGIN_ADDRESS,
    destinationAddress: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038, India',
    stage: 'out_for_delivery',
    estimatedDelivery: 'Arriving today by 6:30 PM',
    placedAtLabel: '11 Nov 2026',
    courierPartner: 'New Way White-Glove Express',
    trackingCode: 'NWEX-IN-904812',
    totalItems: 2,
    totalAmount: 10953.6,
    itemsSummary: [
      'Double-Breasted Wool Overcoat (Size M)',
      'Draped Champagne Pleated Silk Dress (Size S)',
    ],
  },
  {
    orderNumber: 'NW-8390',
    customerName: 'Rohan Malhotra',
    originAddress: ATELIER_ORIGIN_ADDRESS,
    destinationAddress: 'Khan Market, New Delhi, Delhi 110003, India',
    stage: 'in_transit',
    estimatedDelivery: '2–3 business days',
    placedAtLabel: '12 Nov 2026',
    courierPartner: 'New Way Express Air Cargo',
    trackingCode: 'NWEX-IN-904390',
    totalItems: 1,
    totalAmount: 6148.8,
    itemsSummary: ['Espresso Suede Utility Overshirt (Size L)'],
  },
  {
    orderNumber: 'NW-8275',
    customerName: 'Meera Deshmukh',
    originAddress: ATELIER_ORIGIN_ADDRESS,
    destinationAddress: 'Lane 7, Koregaon Park, Pune, Maharashtra 411001, India',
    stage: 'local_hub',
    estimatedDelivery: 'Tomorrow, 11:00 AM – 2:00 PM',
    placedAtLabel: '12 Nov 2026',
    courierPartner: 'New Way Intercity Fleet',
    trackingCode: 'NWEX-IN-904275',
    totalItems: 1,
    totalAmount: 4692.8,
    itemsSummary: ['Obsidian Bias-Cut Satin Midi Dress (Size M)'],
  },
];

export function getStageMeta(stage: ShipmentStageId): ShipmentStageMeta {
  return (
    SHIPMENT_STAGES.find((entry) => entry.id === stage) ?? SHIPMENT_STAGES[0]
  );
}

export function normalizeOrderNumber(input: string): string {
  return input.trim().replace(/^#/, '').toUpperCase();
}

export function trackingRecordFromConfirmation(
  confirmation: OrderConfirmation
): ShipmentTrackingRecord {
  const numericSeed = confirmation.orderNumber.replace(/\D/g, '') || '1001';
  return {
    orderNumber: confirmation.orderNumber,
    customerName: confirmation.customerName,
    originAddress: ATELIER_ORIGIN_ADDRESS,
    destinationAddress: confirmation.shippingAddress,
    stage: 'packed',
    estimatedDelivery: confirmation.estimatedDelivery,
    placedAtLabel: confirmation.placedAt,
    courierPartner: 'New Way White-Glove Express',
    trackingCode: `NWEX-IN-${numericSeed}`,
    totalItems: confirmation.summary.totalItems,
    totalAmount: confirmation.summary.total,
    itemsSummary: confirmation.items.map(
      (item) => `${item.product.name} (Size ${item.size})`
    ),
  };
}

export function trackingRecordFromPersistedOrder(
  order: PersistedOrder
): ShipmentTrackingRecord {
  const numericSeed = order.orderNumber.replace(/\D/g, '') || '1001';
  const defaultStage: ShipmentStageId =
    order.status === 'cancelled' ? 'packed' : 'in_transit';

  return {
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    originAddress: ATELIER_ORIGIN_ADDRESS,
    destinationAddress: order.shippingAddress,
    stage: defaultStage,
    estimatedDelivery: order.estimatedDelivery,
    placedAtLabel: new Date(order.createdAtMs).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    courierPartner: 'New Way White-Glove Express',
    trackingCode: `NWEX-IN-${numericSeed}`,
    totalItems: order.totalItems,
    totalAmount: order.total,
    isCancelled: order.status === 'cancelled',
    itemsSummary: order.items.map((item) => `${item.name} (Size ${item.size})`),
  };
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

/**
 * Interpolates a LatLng position and compass bearing along a polyline path
 * for fraction progress in [0, 1].
 */
export function interpolatePolylinePoint(
  path: LatLngPoint[],
  progress: number
): { position: LatLngPoint | null; headingDeg: number } {
  if (path.length === 0) {
    return { position: null, headingDeg: 0 };
  }
  if (path.length === 1) {
    return { position: path[0], headingDeg: 0 };
  }

  const clamped = Math.min(1, Math.max(0, progress));
  const segmentLengths: number[] = [];
  let totalLength = 0;

  for (let i = 0; i < path.length - 1; i += 1) {
    const dLat = path[i + 1].lat - path[i].lat;
    const dLng = path[i + 1].lng - path[i].lng;
    const len = Math.hypot(dLat, dLng);
    segmentLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) {
    return { position: path[0], headingDeg: 0 };
  }

  const targetDist = clamped * totalLength;
  let accumulated = 0;

  for (let i = 0; i < segmentLengths.length; i += 1) {
    const segLen = segmentLengths[i];
    if (accumulated + segLen >= targetDist || i === segmentLengths.length - 1) {
      const localT = segLen > 0 ? (targetDist - accumulated) / segLen : 0;
      const a = path[i];
      const b = path[i + 1];
      const lat = a.lat + (b.lat - a.lat) * localT;
      const lng = a.lng + (b.lng - a.lng) * localT;
      const headingDeg =
        (Math.atan2(b.lng - a.lng, b.lat - a.lat) * 180) / Math.PI;
      return {
        position: { lat, lng },
        headingDeg: (headingDeg + 360) % 360,
      };
    }
    accumulated += segLen;
  }

  return { position: path[path.length - 1], headingDeg: 0 };
}
