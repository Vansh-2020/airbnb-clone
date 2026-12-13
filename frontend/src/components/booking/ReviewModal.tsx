"use client";

import { Star } from "lucide-react";
import { useState } from "react";

import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import type { Booking } from "@/lib/types";

const CATEGORIES = ["cleanliness", "accuracy", "communication", "location", "value"] as const;

/** Leave a review after a completed stay (bonus feature). */
export default function ReviewModal({ booking, onClose, onDone }: { booking: Booking | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [scores, setScores] = useState<Record<string, number>>({ rating: 0, cleanliness: 5, accuracy: 5, communication: 5, location: 5, value: 5 });
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!booking) return;
    if (!scores.rating) return setError("Choose an overall rating.");
    if (comment.trim().length < 10) return setError("Tell future guests a little more (at least 10 characters).");
    setSaving(true);
    setError(null);
    try {
      await api.createReview(booking.listing.id, { booking_id: booking.id, ...scores, comment: comment.trim() });
      toast.success("Thanks for your review!");
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't post your review.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title="Write a review"
      footer={
        <div className="flex justify-end">
          <Button onClick={submit} loading={saving}>Submit review</Button>
        </div>
      }
    >
      {booking && (
        <>
          <h3 className="text-[22px] font-extrabold">How was your stay at {booking.listing.title}?</h3>
          <div className="mt-6">
            <p className="mb-2 font-semibold">Overall</p>
            <StarInput value={scores.rating} onChange={(v) => setScores({ ...scores, rating: v })} size={36} />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CATEGORIES.map((c) => (
              <div key={c} className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
                <span className="text-sm font-semibold capitalize">{c}</span>
                <StarInput value={scores[c]} onChange={(v) => setScores({ ...scores, [c]: v })} size={16} />
              </div>
            ))}
          </div>
          <label className="mt-6 block">
            <span className="mb-2 block font-semibold">Share your experience</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder="What did you love? Anything future guests should know?"
              className="w-full rounded-xl border border-line-strong bg-transparent p-4 outline-none focus:border-ink focus:ring-1 focus:ring-ink"
            />
          </label>
          {error && <p className="mt-2 text-sm font-semibold text-brand-dark">{error}</p>}
        </>
      )}
    </Modal>
  );
}

function StarInput({ value, onChange, size }: { value: number; onChange: (v: number) => void; size: number }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}>
          <Star size={size} className={(hover || value) >= n ? "fill-ink text-ink" : "text-line-strong"} strokeWidth={1.5} />
        </button>
      ))}
    </div>
  );
}
