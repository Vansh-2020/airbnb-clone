"use client";

/**
 * Airbnb-style two-month date range picker.
 *
 * Rules:
 *  - Nights inside a booked range [start, end) can't be selected.
 *  - A booked range's start day can still be a check-out day (the next guest arrives
 *    after you leave), which is why the "max check-out" is the first booked start.
 *  - Clicking a day before the current check-in starts a new selection.
 */
import {
  addDays, addMonths, eachDayOfInterval, endOfMonth, format, getDay, isAfter, isBefore, isSameDay,
  isSameMonth, startOfDay, startOfMonth,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { toDate, toISO } from "@/lib/format";
import type { DateRange } from "@/lib/types";

interface Props {
  checkIn: string | null;
  checkOut: string | null;
  onChange: (checkIn: string | null, checkOut: string | null) => void;
  blocked?: DateRange[];
  months?: 1 | 2;
  minNights?: number;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function DateRangeCalendar({ checkIn, checkOut, onChange, blocked = [], months = 2, minNights = 1 }: Props) {
  const today = startOfDay(new Date());
  const [cursor, setCursor] = useState(() => startOfMonth(checkIn ? toDate(checkIn) : today));
  const [hovered, setHovered] = useState<Date | null>(null);

  const ranges = useMemo(() => blocked.map((r) => ({ start: toDate(r.start), end: toDate(r.end) })), [blocked]);
  const start = checkIn ? toDate(checkIn) : null;
  const end = checkOut ? toDate(checkOut) : null;

  /** Is the night starting on `day` already booked? */
  const nightBooked = (day: Date) => ranges.some((r) => !isBefore(day, r.start) && isBefore(day, r.end));

  /** Latest allowed check-out once a check-in is chosen (first booked night after it). */
  const maxCheckout = useMemo(() => {
    if (!start || end) return null;
    const next = ranges.filter((r) => isAfter(r.start, start)).sort((a, b) => +a.start - +b.start)[0];
    return next ? next.start : null;
  }, [ranges, start, end]);

  const selectingCheckout = Boolean(start && !end);

  function isDisabled(day: Date) {
    if (isBefore(day, today)) return true;
    if (selectingCheckout && start) {
      if (isAfter(day, start)) {
        if (maxCheckout && isAfter(day, maxCheckout)) return true;
        return addDays(start, minNights) > day;
      }
      // Days before check-in restart the selection, so they're allowed if the night is free.
    }
    return nightBooked(day);
  }

  function handleClick(day: Date) {
    if (isDisabled(day)) return;
    if (!start || end || !isAfter(day, start)) {
      onChange(toISO(day), null);
      return;
    }
    onChange(toISO(start), toISO(day));
  }

  function inRange(day: Date) {
    const rangeEnd = end ?? (selectingCheckout ? hovered : null);
    if (!start || !rangeEnd) return false;
    return isAfter(day, start) && isBefore(day, rangeEnd);
  }

  const canGoBack = isAfter(cursor, startOfMonth(today));

  return (
    <div className="select-none">
      <div className="relative flex flex-col gap-8 md:flex-row md:gap-10">
        <button
          type="button"
          onClick={() => setCursor((c) => addMonths(c, -1))}
          disabled={!canGoBack}
          className="absolute left-0 top-0 rounded-full p-1.5 hover:bg-soft disabled:opacity-20"
          aria-label="Previous month"
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          onClick={() => setCursor((c) => addMonths(c, 1))}
          className="absolute right-0 top-0 rounded-full p-1.5 hover:bg-soft"
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
        {Array.from({ length: months }, (_, i) => addMonths(cursor, i)).map((month) => (
          <Month
            key={month.toISOString()}
            month={month}
            start={start}
            end={end}
            isDisabled={isDisabled}
            inRange={inRange}
            onClick={handleClick}
            onHover={setHovered}
            blockedLook={(d) => nightBooked(d) && !isBefore(d, today)}
          />
        ))}
      </div>
    </div>
  );
}

function Month({
  month, start, end, isDisabled, inRange, onClick, onHover, blockedLook,
}: {
  month: Date;
  start: Date | null;
  end: Date | null;
  isDisabled: (d: Date) => boolean;
  inRange: (d: Date) => boolean;
  onClick: (d: Date) => void;
  onHover: (d: Date | null) => void;
  blockedLook: (d: Date) => boolean;
}) {
  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const leading = getDay(days[0]);

  return (
    <div className="w-full md:w-[308px]">
      <h3 className="mb-4 text-center text-base font-bold">{format(month, "MMMM yyyy")}</h3>
      <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted">
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7" onMouseLeave={() => onHover(null)}>
        {Array.from({ length: leading }, (_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {days.map((day) => {
          const disabled = isDisabled(day);
          const isStart = start && isSameDay(day, start);
          const isEnd = end && isSameDay(day, end);
          const selected = isStart || isEnd;
          const between = inRange(day);
          const hasRange = Boolean(start && end);
          return (
            <div
              key={day.toISOString()}
              className={`relative aspect-square py-px ${between ? "bg-soft" : ""} ${
                isStart && hasRange ? "bg-gradient-to-r from-transparent from-50% to-soft to-50%" : ""
              } ${isEnd ? "bg-gradient-to-l from-transparent from-50% to-soft to-50%" : ""}`}
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => onClick(day)}
                onMouseEnter={() => onHover(day)}
                aria-label={format(day, "EEEE, MMMM d, yyyy")}
                aria-pressed={Boolean(selected)}
                className={`relative flex h-full w-full items-center justify-center rounded-full text-sm font-semibold transition ${
                  selected
                    ? "bg-ink text-on-ink"
                    : disabled
                      ? `cursor-not-allowed text-[#b0b0b0] dark:text-zinc-600 ${blockedLook(day) ? "line-through" : ""}`
                      : "hover:ring-1 hover:ring-ink"
                } ${isSameMonth(day, month) ? "" : "invisible"}`}
              >
                {format(day, "d")}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
