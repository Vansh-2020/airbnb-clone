"use client";

import { ArrowDown, ArrowUp, ImagePlus, Link2, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { PROPERTY_TYPES } from "@/components/explore/filters";
import { LocationMap } from "@/components/map";
import { DynamicIcon } from "@/components/ui/icons";
import { Button, Counter, SafeImage } from "@/components/ui/primitives";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";
import type { Amenity, Category, ListingDetail, ListingPayload } from "@/lib/types";

const STEPS = [
  { key: "type", title: "Which of these best describes your place?", fields: ["property_type", "room_type"] },
  { key: "location", title: "Where's your place located?", fields: ["city", "country", "state", "address", "latitude", "longitude"] },
  { key: "basics", title: "Share some basics about your place", fields: ["max_guests", "bedrooms", "beds", "bathrooms"] },
  { key: "amenities", title: "Tell guests what your place has to offer", fields: ["amenity_ids"] },
  { key: "photos", title: "Add some photos of your place", fields: ["image_urls"] },
  { key: "describe", title: "Now, let's give your place a title", fields: ["title", "description", "category_slug"] },
  { key: "price", title: "Now, set your price", fields: ["price_per_night", "cleaning_fee"] },
  { key: "review", title: "Review your listing", fields: ["is_active"] },
] as const;

const EMPTY: ListingPayload = {
  title: "", description: "", property_type: "house", room_type: "entire", category_slug: null,
  address: "", city: "", state: "", country: "India", latitude: null, longitude: null,
  max_guests: 4, bedrooms: 1, beds: 1, bathrooms: "1", price_per_night: "3500", cleaning_fee: "500",
  amenity_ids: [], image_urls: [], is_active: true,
};

function fromListing(l: ListingDetail): ListingPayload {
  return {
    title: l.title, description: l.description, property_type: l.property_type, room_type: l.room_type,
    category_slug: l.category?.slug ?? null, address: l.address, city: l.city, state: l.state, country: l.country,
    latitude: l.latitude, longitude: l.longitude, max_guests: l.max_guests, bedrooms: l.bedrooms, beds: l.beds,
    bathrooms: String(Number(l.bathrooms)), price_per_night: String(Math.round(Number(l.price_per_night))),
    cleaning_fee: String(Math.round(Number(l.cleaning_fee))), amenity_ids: l.amenities.map((a) => a.id),
    image_urls: l.images.map((i) => i.url), is_active: l.is_active,
  };
}

/** Airbnb-style multi-step "create / edit your listing" flow. */
export default function ListingForm({ existing }: { existing?: ListingDetail }) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = Boolean(existing);
  const [data, setData] = useState<ListingPayload>(existing ? fromListing(existing) : EMPTY);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api.amenities().then(setAmenities).catch(() => {});
    api.categories().then(setCategories).catch(() => {});
  }, []);

  const set = <K extends keyof ListingPayload>(key: K, value: ListingPayload[K]) => {
    setData((d) => ({ ...d, [key]: value }));
    setErrors((e) => {
      const next = { ...e };
      delete next[key];
      return next;
    });
  };

  /** Client-side checks for one step (the API validates everything again). */
  function validate(i: number): Record<string, string> {
    const e: Record<string, string> = {};
    const key = STEPS[i].key;
    if (key === "location") {
      if (!data.city.trim()) e.city = "Enter a city.";
      if (!data.country.trim()) e.country = "Enter a country.";
    }
    if (key === "basics" && data.beds < 1) e.beds = "Add at least one bed.";
    if (key === "photos" && data.image_urls.length === 0) e.image_urls = "Add at least one photo.";
    if (key === "describe") {
      if (data.title.trim().length < 5) e.title = "Titles need at least 5 characters.";
      if (data.description.trim().length < 20) e.description = "Write at least 20 characters.";
    }
    if (key === "price") {
      if (!(Number(data.price_per_night) >= 100)) e.price_per_night = "Set a nightly price of at least ₹100.";
      if (Number(data.cleaning_fee) < 0) e.cleaning_fee = "Cleaning fee can't be negative.";
    }
    return e;
  }

  const next = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) {
      setStep((s) => Math.min(STEPS.length - 1, s + 1));
      window.scrollTo({ top: 0 });
    }
  };

  const save = async () => {
    for (let i = 0; i < STEPS.length; i++) {
      const e = validate(i);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        return;
      }
    }
    setSaving(true);
    const payload = { ...data, title: data.title.trim(), description: data.description.trim() };
    try {
      const saved = isEdit ? await api.updateListing(existing!.id, payload) : await api.createListing(payload);
      toast.success(isEdit ? "Changes saved" : "Your listing is live! 🎉", { image: saved.images[0]?.url });
      router.push(isEdit ? "/host" : `/rooms/${saved.id}`);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        const fieldErrors: Record<string, string> = {};
        Object.keys(err.errors).forEach((k) => (fieldErrors[k] = err.field(k) ?? "Invalid value"));
        setErrors(fieldErrors);
        const badStep = STEPS.findIndex((s) => s.fields.some((f) => f in fieldErrors));
        if (badStep >= 0) setStep(badStep);
      }
      toast.error(err instanceof Error ? err.message : "Couldn't save the listing.");
    } finally {
      setSaving(false);
    }
  };

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="flex min-h-[calc(100vh-81px)] flex-col">
      <div className="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-40 pt-8 sm:px-6 md:px-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-muted">
            {isEdit ? `Editing · ${existing!.title}` : "Create a new listing"} · Step {step + 1} of {STEPS.length}
          </p>
          {isEdit && (
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {STEPS.map((s, i) => (
                <button
                  key={s.key}
                  onClick={() => setStep(i)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold capitalize ${i === step ? "bg-ink text-on-ink" : "bg-soft hover:bg-soft-2"}`}
                >
                  {s.key}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mx-auto max-w-[640px]">
          <h1 className="mb-8 text-[28px] font-extrabold leading-tight md:text-[32px]">{STEPS[step].title}</h1>

          {STEPS[step].key === "type" && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PROPERTY_TYPES.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => set("property_type", t.value)}
                    className={`flex h-28 flex-col justify-between rounded-xl border-2 p-4 text-left transition ${
                      data.property_type === t.value ? "border-ink bg-soft" : "border-line hover:border-ink"
                    }`}
                  >
                    <DynamicIcon name={t.icon} size={32} />
                    <span className="font-semibold">{t.label}</span>
                  </button>
                ))}
              </div>
              <h2 className="mb-4 mt-10 text-xl font-extrabold">What type of place will guests have?</h2>
              <div className="space-y-3">
                {([
                  ["entire", "An entire place", "Guests have the whole place to themselves."],
                  ["private", "A room", "Guests have their own room in a home, plus access to shared spaces."],
                  ["shared", "A shared room", "Guests sleep in a room or common area that may be shared."],
                ] as const).map(([v, title, body]) => (
                  <button
                    key={v}
                    onClick={() => set("room_type", v)}
                    className={`w-full rounded-xl border-2 p-5 text-left transition ${data.room_type === v ? "border-ink bg-soft" : "border-line hover:border-ink"}`}
                  >
                    <span className="block font-bold">{title}</span>
                    <span className="block text-sm text-muted">{body}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {STEPS[step].key === "location" && (
            <div className="space-y-4">
              <p className="-mt-4 text-muted">Your address is only shared with guests after they&apos;ve made a reservation.</p>
              <div className="overflow-hidden rounded-xl border border-line-strong">
                <Field label="Street address" value={data.address} onChange={(v) => set("address", v)} />
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  <Field label="City" value={data.city} onChange={(v) => set("city", v)} error={errors.city} className="sm:border-r" />
                  <Field label="State / region" value={data.state} onChange={(v) => set("state", v)} />
                </div>
                <Field label="Country" value={data.country} onChange={(v) => set("country", v)} error={errors.country} />
              </div>
              <FieldError msg={errors.city || errors.country} />
              <p className="pt-4 font-bold">Pin the location</p>
              <p className="-mt-2 text-sm text-muted">Click on the map to place the pin. This powers the map on your listing page.</p>
              <div className="isolate h-80 overflow-hidden rounded-xl border border-line">
                <LocationMap
                  lat={data.latitude ? Number(data.latitude) : 20.59}
                  lng={data.longitude ? Number(data.longitude) : 78.96}
                  zoom={data.latitude ? 12 : 4}
                  approximate={false}
                  onPick={(lat, lng) => {
                    set("latitude", lat.toFixed(6));
                    set("longitude", lng.toFixed(6));
                  }}
                />
              </div>
              <p className="text-xs text-muted">
                {data.latitude && data.longitude ? `Pinned at ${Number(data.latitude).toFixed(4)}, ${Number(data.longitude).toFixed(4)}` : "No pin yet (optional)"}
              </p>
            </div>
          )}

          {STEPS[step].key === "basics" && (
            <div className="divide-y divide-line">
              <Counter label="Guests" value={data.max_guests} min={1} max={16} onChange={(v) => set("max_guests", v)} />
              <Counter label="Bedrooms" value={data.bedrooms} min={0} max={20} onChange={(v) => set("bedrooms", v)} />
              <Counter label="Beds" value={data.beds} min={1} max={30} onChange={(v) => set("beds", v)} />
              <Counter
                label="Bathrooms"
                value={Number(data.bathrooms)}
                min={1}
                max={20}
                onChange={(v) => set("bathrooms", String(v))}
              />
              <FieldError msg={errors.beds || errors.max_guests} />
            </div>
          )}

          {STEPS[step].key === "amenities" && (
            <>
              <p className="-mt-4 mb-6 text-muted">You can add more amenities after you publish your listing.</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {amenities.map((a) => {
                  const on = data.amenity_ids.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      onClick={() => set("amenity_ids", on ? data.amenity_ids.filter((x) => x !== a.id) : [...data.amenity_ids, a.id])}
                      className={`flex h-24 flex-col justify-between rounded-xl border-2 p-4 text-left text-sm font-semibold transition ${on ? "border-ink bg-soft" : "border-line hover:border-ink"}`}
                    >
                      <DynamicIcon name={a.icon} size={26} />
                      {a.name}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {STEPS[step].key === "photos" && (
            <PhotosStep urls={data.image_urls} onChange={(urls) => set("image_urls", urls)} error={errors.image_urls} />
          )}

          {STEPS[step].key === "describe" && (
            <div className="space-y-8">
              <div>
                <p className="-mt-4 mb-4 text-muted">Short titles work best. Have fun with it — you can always change it later.</p>
                <textarea
                  value={data.title}
                  maxLength={120}
                  rows={2}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="Sea-view villa with private pool"
                  className={`w-full rounded-xl border bg-transparent p-5 text-xl font-semibold outline-none focus:ring-2 focus:ring-ink ${errors.title ? "border-brand" : "border-line-strong"}`}
                />
                <div className="flex justify-between text-sm text-muted">
                  <FieldError msg={errors.title} />
                  <span className="ml-auto">{data.title.length}/120</span>
                </div>
              </div>
              <div>
                <h2 className="mb-2 text-xl font-extrabold">Create your description</h2>
                <textarea
                  value={data.description}
                  rows={8}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Share what makes your place special."
                  className={`w-full rounded-xl border bg-transparent p-5 outline-none focus:ring-2 focus:ring-ink ${errors.description ? "border-brand" : "border-line-strong"}`}
                />
                <FieldError msg={errors.description} />
              </div>
              <div>
                <h2 className="mb-3 text-xl font-extrabold">Which category fits best?</h2>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <button
                      key={c.slug}
                      onClick={() => set("category_slug", data.category_slug === c.slug ? null : c.slug)}
                      className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${data.category_slug === c.slug ? "border-ink bg-ink text-on-ink" : "border-line hover:border-ink"}`}
                    >
                      <DynamicIcon name={c.icon} size={16} /> {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {STEPS[step].key === "price" && (
            <div>
              <p className="-mt-4 mb-10 text-muted">You can change it anytime.</p>
              <div className="flex items-center justify-center text-[48px] font-extrabold sm:text-[64px] md:text-[96px]">
                <span>₹</span>
                <input
                  value={data.price_per_night}
                  inputMode="numeric"
                  onChange={(e) => set("price_per_night", e.target.value.replace(/[^\d]/g, "").slice(0, 7))}
                  className="w-[5.5ch] bg-transparent outline-none"
                  style={{ width: `${Math.max(2, data.price_per_night.length) + 0.3}ch` }}
                  aria-label="Nightly price"
                />
              </div>
              <FieldError msg={errors.price_per_night} center />
              <div className="mx-auto mt-6 max-w-sm space-y-2 rounded-xl border border-line p-5 text-[15px]">
                <div className="flex justify-between"><span>Base price</span><span>{money(Number(data.price_per_night) || 0)}</span></div>
                <div className="flex justify-between"><span>Guest service fee</span><span>{money(Math.round((Number(data.price_per_night) || 0) * 0.14))}</span></div>
                <div className="flex justify-between border-t border-line pt-2 font-bold">
                  <span>Guest price before taxes</span>
                  <span>{money(Math.round((Number(data.price_per_night) || 0) * 1.14))}</span>
                </div>
              </div>
              <label className="mx-auto mt-8 flex max-w-sm items-center justify-between rounded-xl border border-line-strong px-5 py-4">
                <span>
                  <span className="block font-semibold">Cleaning fee</span>
                  <span className="block text-sm text-muted">Charged once per stay</span>
                </span>
                <span className="flex items-center font-semibold">
                  ₹
                  <input
                    value={data.cleaning_fee}
                    inputMode="numeric"
                    onChange={(e) => set("cleaning_fee", e.target.value.replace(/[^\d]/g, "").slice(0, 6))}
                    className="w-20 bg-transparent text-right outline-none"
                    aria-label="Cleaning fee"
                  />
                </span>
              </label>
            </div>
          )}

          {STEPS[step].key === "review" && (
            <div>
              <p className="-mt-4 mb-8 text-muted">Here&apos;s what we&apos;ll show to guests. Make sure everything looks good.</p>
              <div className="rounded-2xl bg-elevated p-5 shadow-[0_6px_20px_rgba(0,0,0,0.15)] dark:shadow-card">
                <SafeImage src={data.image_urls[0]} alt="Cover photo" className="aspect-square w-full rounded-xl" />
                <div className="mt-4 flex justify-between">
                  <div>
                    <p className="text-lg font-bold">{data.title || "Your title"}</p>
                    <p className="text-muted">{[data.city, data.country].filter(Boolean).join(", ")}</p>
                  </div>
                  <span className="text-sm font-semibold">New ★</span>
                </div>
                <p className="mt-1"><b>{money(Number(data.price_per_night) || 0)}</b> night</p>
              </div>
              <label className="mt-8 flex items-center justify-between rounded-xl border border-line p-5">
                <span>
                  <span className="block font-bold">Publish listing</span>
                  <span className="block text-sm text-muted">Paused listings stay hidden from search</span>
                </span>
                <input
                  type="checkbox"
                  checked={data.is_active}
                  onChange={(e) => set("is_active", e.target.checked)}
                  className="h-6 w-6 accent-ink"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Sticky footer with progress bar, like Airbnb's listing flow */}
      <div className="fixed inset-x-0 bottom-16 z-30 bg-surface md:bottom-0">
        <div className="h-1.5 bg-soft-2">
          <div className="h-full bg-ink transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-2 px-4 py-4 md:px-10">
          <button
            onClick={() => (step === 0 ? router.push("/host") : setStep(step - 1))}
            className="rounded-lg px-2 py-2 font-bold underline hover:bg-soft"
          >
            {step === 0 ? "Exit" : "Back"}
          </button>
          <div className="flex gap-2 md:gap-3">
            {isEdit && step < STEPS.length - 1 && (
              <Button variant="outline" onClick={save} loading={saving} className="px-4! py-2.5! text-sm! md:px-6! md:py-3.5! md:text-base!">Save changes</Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button onClick={next} className="px-4! py-2.5! text-sm! md:px-6! md:py-3.5! md:text-base!">Next</Button>
            ) : (
              <Button variant="primary" onClick={save} loading={saving} className="px-4! py-2.5! text-sm! md:px-6! md:py-3.5! md:text-base!">
                {isEdit ? "Save changes" : "Publish listing"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, error, className = "" }: {
  label: string; value: string; onChange: (v: string) => void; error?: string; className?: string;
}) {
  return (
    <label className={`block border-b border-line-strong px-4 py-2.5 last:border-b-0 ${error ? "bg-red-50 dark:bg-red-950/40" : ""} ${className}`}>
      <span className={`block text-xs ${error ? "text-brand-dark" : "text-muted"}`}>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="w-full bg-transparent outline-none" />
    </label>
  );
}

function FieldError({ msg, center }: { msg?: string; center?: boolean }) {
  if (!msg) return null;
  return <p className={`mt-2 text-sm font-semibold text-brand-dark ${center ? "text-center" : ""}`}>{msg}</p>;
}

function PhotosStep({ urls, onChange, error }: { urls: string[]; onChange: (u: string[]) => void; error?: string }) {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const addUrl = () => {
    const value = url.trim();
    if (!/^https?:\/\/.+/i.test(value)) {
      toast.error("Enter a full image URL starting with http(s)://");
      return;
    }
    if (urls.includes(value)) return toast.show("That photo is already added.");
    onChange([...urls, value]);
    setUrl("");
  };

  const compressImage = async (file: File): Promise<File> => {
    // Skip small files or GIFs (preserve animation); downscale large photos before upload.
    if (file.size <= 350_000 || file.type === "image/gif" || !file.type.startsWith("image/")) {
      return file;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        return file;
      }
      ctx.drawImage(bitmap, 0, 0, w, h);
      bitmap.close();
      const targetType = file.type === "image/png" ? "image/webp" : "image/jpeg";
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, targetType, 0.84));
      if (!blob || blob.size >= file.size) return file;
      const ext = targetType === "image/webp" ? ".webp" : ".jpg";
      const stem = file.name.replace(/\.[^.]+$/, "");
      return new File([blob], `${stem}${ext}`, { type: targetType });
    } catch {
      return file;
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const batch = Array.from(files).slice(0, 10);
    const settled = await Promise.all(
      batch.map(async (file) => {
        try {
          const prepared = await compressImage(file);
          const res = await api.uploadImage(prepared);
          return res.url;
        } catch (e) {
          toast.error(e instanceof Error ? `${file.name}: ${e.message}` : "Upload failed");
          return null;
        }
      }),
    );
    const added = settled.filter((u): u is string => Boolean(u));
    if (added.length) onChange([...urls, ...added]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const move = (i: number, d: number) => {
    const next = [...urls];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <div>
      <p className="-mt-4 mb-6 text-muted">Upload photos or paste image links. The first photo is your cover.</p>
      <div
        className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line-strong bg-soft/50 px-6 py-10 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
      >
        <ImagePlus size={48} strokeWidth={1.25} />
        <p className="mt-3 text-lg font-bold">Drag your photos here</p>
        <p className="text-sm text-muted">JPG, PNG or WEBP, up to 5 MB each</p>
        <Button variant="outline" className="mt-4" onClick={() => fileRef.current?.click()} loading={uploading}>
          <Upload size={16} /> Upload from your device
        </Button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line-strong px-3">
          <Link2 size={16} className="text-muted" />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addUrl()}
            placeholder="https://images.example.com/photo.jpg"
            className="w-full bg-transparent py-3 text-sm outline-none"
            aria-label="Image URL"
          />
        </div>
        <Button onClick={addUrl} className="px-5!">Add</Button>
      </div>
      <FieldError msg={error} />

      {urls.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-3">
          {urls.map((u, i) => (
            <div key={u} className={`group relative overflow-hidden rounded-xl bg-soft ${i === 0 ? "col-span-2 aspect-[16/10]" : "aspect-square"}`}>
              <SafeImage src={u} alt={`Photo ${i + 1}`} className="h-full w-full" />
              {i === 0 && <span className="absolute left-3 top-3 rounded-md bg-white px-2.5 py-1 text-xs font-bold text-[#222222] shadow dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5]">Cover photo</span>}
              <div className="absolute right-2 top-2 flex gap-1">
                {i > 0 && (
                  <PhotoAction onClick={() => move(i, -1)} label="Move earlier"><ArrowUp size={14} /></PhotoAction>
                )}
                {i < urls.length - 1 && (
                  <PhotoAction onClick={() => move(i, 1)} label="Move later"><ArrowDown size={14} /></PhotoAction>
                )}
                <PhotoAction onClick={() => onChange(urls.filter((x) => x !== u))} label="Remove photo"><Trash2 size={14} /></PhotoAction>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PhotoAction({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#222222] shadow hover:scale-105 dark:bg-[#1a1a1f]/90 dark:text-[#f4f4f5]">
      {children}
    </button>
  );
}
