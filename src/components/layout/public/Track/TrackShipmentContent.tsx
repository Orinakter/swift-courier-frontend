"use client";

import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Route,
  Scale,
  Search,
  ShieldCheck,
  Truck,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { FetchError } from "ofetch";
import { type FormEvent, useEffect, useState } from "react";
import PublicPageNormalBg from "@/components/layout/public/Background/PublicPageNormalBg";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";
import { useTrackShipment } from "@/hooks/shipment.hook";
import type {
  IPublicShipmentTracking,
  ShipmentStatus,
} from "@/types/shipment.type";

const PROGRESS_STEPS: { status: ShipmentStatus; label: string }[] = [
  { status: "CREATED", label: "Created" },
  { status: "READY_FOR_PAYMENT", label: "Awaiting Payment" },
  { status: "PENDING", label: "Pending Pickup" },
  { status: "ASSIGNED", label: "Courier Assigned" },
  { status: "PICKED_UP", label: "Picked Up" },
  { status: "IN_TRANSIT", label: "In Transit" },
  { status: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { status: "DELIVERED", label: "Delivered" },
];

const STATUS_META: Record<
  ShipmentStatus,
  { label: string; description: string; badgeClass: string }
> = {
  CREATED: {
    label: "Created",
    description: "Shipment request has been submitted.",
    badgeClass:
      "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
  },
  READY_FOR_PAYMENT: {
    label: "Ready for Payment",
    description: "Delivery fee calculated and awaiting payment.",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  },
  PENDING: {
    label: "Pending Assignment",
    description: "Payment confirmed. Waiting for courier assignment.",
    badgeClass:
      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  },
  ASSIGNED: {
    label: "Courier Assigned",
    description: "Pickup and delivery couriers have been assigned.",
    badgeClass:
      "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
  },
  PICKED_UP: {
    label: "Picked Up",
    description: "Parcel has been collected from the pickup zone.",
    badgeClass:
      "border-indigo-300 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300",
  },
  IN_TRANSIT: {
    label: "In Transit",
    description: "Shipment is moving toward the destination zone.",
    badgeClass:
      "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Delivery",
    description: "Courier is on the way to complete delivery.",
    badgeClass:
      "border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300",
  },
  DELIVERED: {
    label: "Delivered",
    description: "Shipment has been successfully delivered.",
    badgeClass:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  DELIVERY_FAILED: {
    label: "Delivery Failed",
    description: "Delivery attempt could not be completed.",
    badgeClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  },
  RETURNED: {
    label: "Returned",
    description: "Shipment has been returned to the sender zone.",
    badgeClass:
      "border-purple-300 bg-purple-50 text-purple-800 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-300",
  },
  CANCELLED: {
    label: "Cancelled",
    description: "Shipment has been cancelled.",
    badgeClass:
      "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  },
};

const DEMO_TRACKING_SAMPLES: { number: string; label: string }[] = [
  { number: "SC-DEMO-2026-1001", label: "Delivered" },
  { number: "SC-DEMO-2026-1002", label: "Out for Delivery" },
  { number: "SC-DEMO-2026-1003", label: "In Transit" },
  { number: "SC-DEMO-2026-1004", label: "Picked Up" },
  { number: "SC-DEMO-2026-1005", label: "Pending" },
];

const formatDateTime = (iso: string) => {
  try {
    return format(new Date(iso), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return iso;
  }
};

const formatWeight = (gramsRaw: string) => {
  const grams = Number(gramsRaw);
  if (!Number.isFinite(grams)) return gramsRaw;
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 2)} kg`;
  }
  return `${grams} g`;
};

const formatCurrency = (amountRaw: string | null) => {
  if (!amountRaw) return "Pending";
  const amount = Number(amountRaw);
  if (!Number.isFinite(amount)) return amountRaw;
  return `৳${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const isExceptionStatus = (status: ShipmentStatus) =>
  status === "DELIVERY_FAILED" ||
  status === "RETURNED" ||
  status === "CANCELLED";

const getProgressIndex = (shipment: IPublicShipmentTracking) => {
  const directIdx = PROGRESS_STEPS.findIndex(
    (s) => s.status === shipment.status,
  );
  if (directIdx !== -1) return directIdx;

  // For exception statuses, highlight the furthest standard milestone reached
  let highest = 0;
  for (const ev of shipment.tracking) {
    const idx = PROGRESS_STEPS.findIndex((s) => s.status === ev.status);
    if (idx > highest) highest = idx;
  }
  return highest;
};

export default function TrackShipmentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlNumber = searchParams.get("number")?.trim() ?? "";

  const [inputValue, setInputValue] = useState(urlNumber);
  const [submittedNumber, setSubmittedNumber] = useState(urlNumber);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (urlNumber && urlNumber !== submittedNumber) {
      setInputValue(urlNumber);
      setSubmittedNumber(urlNumber);
      setValidationError(null);
    }
  }, [urlNumber, submittedNumber]);

  const { data, isFetching, isError, error, refetch } =
    useTrackShipment(submittedNumber);

  const shipment = data?.data ?? null;
  const fetchError = error as FetchError | null;
  const isNotFound = isError && fetchError?.status === 404;
  const isBadRequest = isError && fetchError?.status === 400;

  const submitTracking = (rawNumber: string) => {
    const trimmed = rawNumber.trim();
    if (!trimmed) {
      setValidationError("Please enter a shipment tracking number.");
      return;
    }
    if (trimmed.length < 4) {
      setValidationError("Tracking number must be at least 4 characters long.");
      return;
    }
    if (trimmed.length > 64) {
      setValidationError("Tracking number cannot exceed 64 characters.");
      return;
    }

    setValidationError(null);
    setInputValue(trimmed);
    setSubmittedNumber(trimmed);
    router.replace(`/track?number=${encodeURIComponent(trimmed)}`, {
      scroll: false,
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitTracking(inputValue);
  };

  const handleClear = () => {
    setInputValue("");
    setSubmittedNumber("");
    setValidationError(null);
    router.replace("/track", { scroll: false });
  };

  const handleCopyTracking = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.add({
        title: "Copied",
        description: `Tracking number ${value} copied to clipboard.`,
        type: "success",
      });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.add({
        title: "Copy failed",
        description: "Unable to copy tracking number. Please copy it manually.",
        type: "error",
      });
    }
  };

  const statusMeta = shipment ? STATUS_META[shipment.status] : null;
  const progressIndex = shipment ? getProgressIndex(shipment) : -1;
  const exception = shipment ? isExceptionStatus(shipment.status) : false;

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-950 transition-colors duration-300 dark:bg-slate-950 dark:text-white">
      <PublicPageNormalBg />

      <div className="relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-12 sm:px-6 lg:px-8 lg:pt-16">
        {/* Back link */}
        <Link
          href="/about"
          className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-[#e50914]"
        >
          <ArrowLeft className="size-3.5" />
          Back to About SwiftCourier
        </Link>

        {/* Hero / Search Card */}
        <section className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-none sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <Badge
              variant="outline"
              className="mb-5 gap-2 rounded-full border-[#e50914]/25 bg-[#e50914]/5 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#e50914]"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#e50914] opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-[#e50914]" />
              </span>
              Live Shipment Tracking
            </Badge>

            <h1 className="text-3xl font-black tracking-[-0.04em] sm:text-5xl">
              Track your <span className="text-[#e50914]">shipment.</span>
            </h1>

            <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
              Enter your SwiftCourier tracking number below to view real-time
              delivery status, route zones, and milestone history fetched
              directly from our backend.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mx-auto mt-8 max-w-2xl"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  name="trackingNumber"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Enter tracking number (e.g., SC-DEMO-2026-1001)"
                  aria-label="Shipment tracking number"
                  aria-invalid={Boolean(validationError)}
                  className="h-13 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-10 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#e50914]/60 focus:ring-4 focus:ring-[#e50914]/10 dark:border-white/10 dark:bg-slate-950/70 dark:text-white"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear tracking number"
                    className="absolute right-3 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isFetching}
                className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#e50914] px-6 text-sm font-bold text-white shadow-lg shadow-[#e50914]/20 transition-all hover:-translate-y-0.5 hover:bg-[#c70812] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isFetching ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Tracking...
                  </>
                ) : (
                  <>
                    Track Shipment
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>

            {validationError && (
              <p
                role="alert"
                className="mt-3 flex items-center gap-2 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="size-3.5 shrink-0" />
                {validationError}
              </p>
            )}

            {/* Quick demo tracking chips */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Try demo:
              </span>
              {DEMO_TRACKING_SAMPLES.map((sample) => {
                const active = submittedNumber === sample.number;
                return (
                  <button
                    key={sample.number}
                    type="button"
                    onClick={() => submitTracking(sample.number)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-[#e50914] bg-[#e50914] text-white"
                        : "border-slate-200 bg-white/70 text-slate-700 hover:border-[#e50914]/40 hover:text-[#e50914] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                    }`}
                  >
                    {sample.label}
                  </button>
                );
              })}
            </div>
          </form>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="size-3.5 text-[#e50914]" />
            Public tracking protects personal contact details and exact street
            addresses.
          </p>
        </section>

        {/* Results Section */}
        <section className="mt-8" aria-live="polite">
          {/* Loading state */}
          {isFetching && (
            <div className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-8 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center gap-3">
                <Loader2 className="size-5 animate-spin text-[#e50914]" />
                <p className="text-sm font-semibold">
                  Looking up shipment{" "}
                  <span className="font-mono text-[#e50914]">
                    {submittedNumber}
                  </span>
                  ...
                </p>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-20 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/10"
                  />
                ))}
              </div>
              <div className="mt-6 h-36 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-white/10" />
            </div>
          )}

          {/* Empty state */}
          {!submittedNumber && !isFetching && (
            <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center backdrop-blur-xl dark:border-white/15 dark:bg-white/[0.03]">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e50914]/10 text-[#e50914]">
                <Package className="size-7" />
              </div>
              <h2 className="mt-5 text-lg font-bold">Ready to track</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
                Enter your tracking number above or select one of the demo
                shipments to inspect live status updates and tracking history.
              </p>
            </div>
          )}

          {/* Not found / Validation / API Error */}
          {submittedNumber && !isFetching && isError && (
            <div className="rounded-[2rem] border border-rose-200 bg-white/85 p-8 text-center shadow-sm backdrop-blur-xl dark:border-rose-500/30 dark:bg-rose-950/20">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                {isNotFound ? (
                  <Package className="size-7" />
                ) : (
                  <AlertCircle className="size-7" />
                )}
              </div>
              <h2 className="mt-4 text-xl font-bold">
                {isNotFound
                  ? "Shipment not found"
                  : isBadRequest
                    ? "Invalid tracking number"
                    : "Unable to retrieve tracking info"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
                {fetchError?.data?.message ??
                  (isNotFound
                    ? `We couldn't find a shipment matching "${submittedNumber}". Please double-check the tracking number and try again.`
                    : "Something went wrong while contacting the tracking service. Please try again.")}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e50914] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c70812]"
                >
                  <RefreshCw className="size-4" />
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-[#e50914]/40 hover:text-[#e50914] dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                >
                  Clear Search
                </button>
              </div>
            </div>
          )}

          {/* Tracking Result */}
          {shipment && !isFetching && !isError && statusMeta && (
            <div className="space-y-6">
              {/* Header & Summary Card */}
              <div className="rounded-[2rem] border border-slate-200/80 bg-white/85 p-6 shadow-xl shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-white/5 dark:shadow-none sm:p-8">
                <div className="flex flex-col gap-5 border-b border-slate-200/80 pb-6 dark:border-white/10 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                      Tracking Number
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                      <h2 className="font-mono text-2xl font-black tracking-tight sm:text-3xl">
                        {shipment.trackingNumber}
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyTracking(shipment.trackingNumber)
                        }
                        aria-label="Copy tracking number"
                        className="inline-flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-[#e50914]/40 hover:text-[#e50914] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                      >
                        {copied ? (
                          <Check className="size-4 text-emerald-500" />
                        ) : (
                          <Copy className="size-4" />
                        )}
                      </button>
                    </div>
                    <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                      {shipment.parcelName}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ${statusMeta.badgeClass}`}
                    >
                      {shipment.status === "DELIVERED" ? (
                        <CheckCircle2 className="size-3.5" />
                      ) : exception ? (
                        <XCircle className="size-3.5" />
                      ) : (
                        <Truck className="size-3.5" />
                      )}
                      {statusMeta.label}
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
                      {statusMeta.description}
                    </p>
                  </div>
                </div>

                {/* Route Strip */}
                <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-950/50 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e50914]/10 text-[#e50914]">
                      <MapPin className="size-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        Origin Zone
                      </p>
                      <p className="mt-0.5 text-sm font-bold">
                        {shipment.pickupZone?.name ?? "Not assigned"}
                      </p>
                      {shipment.pickupZone?.code && (
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          Code: {shipment.pickupZone.code}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="hidden items-center gap-2 text-slate-400 sm:flex">
                    <span className="h-px w-8 bg-slate-300 dark:bg-white/20" />
                    <Truck className="size-4 text-[#e50914]" />
                    <span className="h-px w-8 bg-slate-300 dark:bg-white/20" />
                  </div>

                  <div className="flex items-start gap-3 sm:justify-end sm:text-right">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 sm:order-2">
                      <MapPin className="size-4" />
                    </div>
                    <div className="sm:order-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                        Destination Zone
                      </p>
                      <p className="mt-0.5 text-sm font-bold">
                        {shipment.deliveryZone?.name ?? "Not assigned"}
                      </p>
                      {shipment.deliveryZone?.code && (
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          Code: {shipment.deliveryZone.code}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Scale className="size-3.5 text-[#e50914]" />
                      Parcel Weight
                    </div>
                    <p className="mt-1.5 text-base font-bold">
                      {formatWeight(shipment.parcelWeightGM)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Route className="size-3.5 text-[#e50914]" />
                      Distance
                    </div>
                    <p className="mt-1.5 text-base font-bold">
                      {shipment.deliveryDistance
                        ? `${Number(shipment.deliveryDistance).toFixed(1)} km`
                        : "Pending"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Wallet className="size-3.5 text-[#e50914]" />
                      Delivery Fee
                    </div>
                    <p className="mt-1.5 text-base font-bold">
                      {formatCurrency(shipment.deliveryFee)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Calendar className="size-3.5 text-[#e50914]" />
                      Created
                    </div>
                    <p className="mt-1.5 text-xs font-bold leading-5 sm:text-sm">
                      {formatDateTime(shipment.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Milestone Progress Bar */}
              <div className="rounded-[2rem] border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/5 sm:p-8">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold sm:text-lg">
                      Delivery Progress
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Last updated {formatDateTime(shipment.updatedAt)}
                    </p>
                  </div>
                  {exception && (
                    <span className="rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                      Exception: {statusMeta.label}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto pb-2">
                  <div className="grid min-w-[680px] grid-cols-8 gap-2">
                    {PROGRESS_STEPS.map((step, idx) => {
                      const done = idx < progressIndex || (idx === progressIndex && shipment.status === "DELIVERED");
                      const current = idx === progressIndex && shipment.status !== "DELIVERED";

                      return (
                        <div
                          key={step.status}
                          className="relative flex flex-col items-center text-center"
                        >
                          {idx < PROGRESS_STEPS.length - 1 && (
                            <span
                              aria-hidden="true"
                              className={`absolute left-1/2 top-4 h-0.5 w-full ${
                                idx < progressIndex
                                  ? "bg-[#e50914]"
                                  : "bg-slate-200 dark:bg-white/10"
                              }`}
                            />
                          )}
                          <span
                            className={`relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                              done
                                ? "border-[#e50914] bg-[#e50914] text-white"
                                : current
                                  ? exception
                                    ? "border-rose-500 bg-rose-500/10 text-rose-600 ring-4 ring-rose-500/15 dark:text-rose-400"
                                    : "border-[#e50914] bg-white text-[#e50914] ring-4 ring-[#e50914]/15 dark:bg-slate-950"
                                  : "border-slate-200 bg-white text-slate-400 dark:border-white/15 dark:bg-slate-950"
                            }`}
                          >
                            {done ? (
                              <Check className="size-4" />
                            ) : current && exception ? (
                              <AlertCircle className="size-4" />
                            ) : (
                              idx + 1
                            )}
                          </span>
                          <span
                            className={`mt-2.5 text-[10px] font-semibold leading-3.5 ${
                              done || current
                                ? "text-slate-900 dark:text-white"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Tracking Event History */}
              <div className="rounded-[2rem] border border-slate-200/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/5 sm:p-8">
                <div className="mb-6 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold sm:text-lg">
                      Tracking History
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {shipment.tracking.length}{" "}
                      {shipment.tracking.length === 1 ? "event" : "events"}{" "}
                      recorded for this shipment
                    </p>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e50914]/10 text-[#e50914]">
                    <Clock3 className="size-5" />
                  </div>
                </div>

                {shipment.tracking.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-white/15">
                    <Clock3 className="mx-auto size-6 text-slate-400" />
                    <p className="mt-3 text-sm font-semibold">
                      No tracking events yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Milestone updates will appear here as the shipment moves.
                    </p>
                  </div>
                ) : (
                  <ol className="space-y-0">
                    {shipment.tracking.map((event, index) => {
                      const eventMeta = STATUS_META[event.status];
                      const isLatest = index === 0;
                      const isLast = index === shipment.tracking.length - 1;
                      const Icon =
                        event.status === "DELIVERED"
                          ? CheckCircle2
                          : event.status === "IN_TRANSIT" ||
                              event.status === "OUT_FOR_DELIVERY"
                            ? Truck
                            : event.status === "PICKED_UP"
                              ? MapPin
                              : isExceptionStatus(event.status)
                                ? AlertCircle
                                : Package;

                      return (
                        <li
                          key={`${event.status}-${event.createdAt}-${index}`}
                          className="relative flex gap-4 pb-6 last:pb-0"
                        >
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className="absolute left-[17px] top-10 h-[calc(100%-24px)] w-px bg-slate-200 dark:bg-white/10"
                            />
                          )}

                          <div
                            className={`relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border ${
                              isLatest
                                ? "border-[#e50914]/40 bg-[#e50914]/10 text-[#e50914] ring-4 ring-[#e50914]/10"
                                : "border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400"
                            }`}
                          >
                            <Icon className="size-4" />
                          </div>

                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold">
                                {eventMeta?.label ?? event.status}
                              </p>
                              {isLatest && (
                                <span className="rounded-full bg-[#e50914]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#e50914]">
                                  Latest
                                </span>
                              )}
                            </div>

                            {event.note && (
                              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                                {event.note}
                              </p>
                            )}

                            <time
                              dateTime={event.createdAt}
                              className="mt-1.5 block text-xs text-slate-500 dark:text-slate-400"
                            >
                              {formatDateTime(event.createdAt)}
                            </time>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
