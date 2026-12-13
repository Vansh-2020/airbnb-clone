"use client";

import { ChevronLeft, ChevronRight, Grid2x2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { SafeImage } from "@/components/ui/primitives";
import type { ListingImage } from "@/lib/types";

/** Desktop: 1 large + 4 small photo mosaic. Mobile: swipeable full-width carousel. */
export default function PhotoGallery({ images, title, overlay }: { images: ListingImage[]; title: string; overlay?: React.ReactNode }) {
  const [tourOpen, setTourOpen] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const [mobileIndex, setMobileIndex] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const shown = images.slice(0, 5);

  const openAt = (i: number) => {
    setTourOpen(true);
    setViewer(i);
  };

  return (
    <>
      {/* Mobile carousel */}
      <div
        className="relative aspect-[4/3] overflow-hidden bg-soft md:hidden"
        onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX === null) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 40) setMobileIndex((i) => Math.min(images.length - 1, Math.max(0, i + (dx < 0 ? 1 : -1))));
          setTouchX(null);
        }}
      >
        <div className="flex h-full transition-transform duration-300" style={{ transform: `translateX(-${mobileIndex * 100}%)` }}>
          {images.map((img, i) => (
            <button key={img.id} className="h-full w-full shrink-0" onClick={() => openAt(i)}>
              {Math.abs(i - mobileIndex) <= 1 ? (
                <SafeImage src={img.url} alt={`${title} photo ${i + 1}`} className="h-full w-full" eager={i === 0} width={800} />
              ) : (
                <div className="h-full w-full bg-soft-2" aria-hidden />
              )}
            </button>
          ))}
        </div>
        {overlay}
        <span className="absolute bottom-4 right-4 rounded-md bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
          {mobileIndex + 1} / {images.length}
        </span>
      </div>

      {/* Desktop mosaic */}
      <div className="relative hidden h-[min(56vh,520px)] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl md:grid">
        {shown.map((img, i) => (
          <button
            key={img.id}
            onClick={() => openAt(i)}
            className={`group relative overflow-hidden bg-soft ${i === 0 ? "col-span-2 row-span-2" : ""} ${
              shown.length < 5 && i === 0 ? "col-span-4" : ""
            }`}
          >
            <SafeImage src={img.url} alt={`${title} photo ${i + 1}`} className="h-full w-full" eager={i < 3} width={i === 0 ? 1080 : 640} />
            <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/15" />
          </button>
        ))}
        <button
          onClick={() => setTourOpen(true)}
          className="absolute bottom-6 right-6 flex items-center gap-2 rounded-lg border border-ink bg-surface px-4 py-1.5 text-sm font-semibold text-ink shadow hover:bg-soft"
        >
          <Grid2x2 size={16} /> Show all photos
        </button>
      </div>

      {tourOpen && (
        <PhotoTour
          images={images}
          title={title}
          onClose={() => {
            setTourOpen(false);
            setViewer(null);
          }}
          viewer={viewer}
          setViewer={setViewer}
        />
      )}
    </>
  );
}

function PhotoTour({ images, title, onClose, viewer, setViewer }: {
  images: ListingImage[]; title: string; onClose: () => void; viewer: number | null; setViewer: (i: number | null) => void;
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (viewer !== null) setViewer(null);
        else onClose();
      }
      if (viewer !== null && e.key === "ArrowRight") setViewer(Math.min(images.length - 1, viewer + 1));
      if (viewer !== null && e.key === "ArrowLeft") setViewer(Math.max(0, viewer - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [viewer, images.length, onClose, setViewer]);

  return createPortal(
    <div className="fixed inset-0 z-[90] animate-slide-up overflow-y-auto bg-surface">
      <div className="sticky top-0 z-10 flex h-16 items-center bg-surface px-4 md:px-6">
        <button onClick={onClose} className="rounded-full p-2 hover:bg-soft" aria-label="Close photo tour">
          <ChevronLeft size={20} />
        </button>
      </div>
      <div className="mx-auto max-w-3xl space-y-2 px-6 pb-16">
        <h2 className="mb-6 text-2xl font-extrabold">Photo tour</h2>
        <div className="grid grid-cols-2 gap-2">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setViewer(i)}
              className={`overflow-hidden bg-soft ${i % 3 === 0 ? "col-span-2 aspect-[3/2]" : "aspect-square"}`}
            >
              <SafeImage src={img.url} alt={`${title} photo ${i + 1}`} className="h-full w-full transition hover:opacity-90" width={900} />
            </button>
          ))}
        </div>
      </div>

      {viewer !== null && (
        <div className="fixed inset-0 z-20 flex flex-col bg-black text-white">
          <div className="flex h-16 items-center justify-between px-6">
            <button onClick={() => setViewer(null)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-white/10">
              <X size={16} /> Close
            </button>
            <span className="text-sm">{viewer + 1} / {images.length}</span>
            <span className="w-20" />
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-10 md:px-24">
            <SafeImage src={images[viewer].url} alt={`${title} photo ${viewer + 1}`} className="max-h-full max-w-full object-contain!" eager width={1600} />
            {viewer > 0 && (
              <button onClick={() => setViewer(viewer - 1)} className="absolute left-4 rounded-full border border-white/40 p-3 hover:bg-white/10 md:left-8" aria-label="Previous photo">
                <ChevronLeft size={20} />
              </button>
            )}
            {viewer < images.length - 1 && (
              <button onClick={() => setViewer(viewer + 1)} className="absolute right-4 rounded-full border border-white/40 p-3 hover:bg-white/10 md:right-8" aria-label="Next photo">
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
