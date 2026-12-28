"use client";

import { useState } from "react";

const TIME_OPTIONS = [
  "6:00 AM", "6:30 AM", "7:00 AM", "7:30 AM", "8:00 AM", "8:30 AM",
  "9:00 AM", "9:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:00 PM", "12:30 PM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM",
  "5:00 PM", "6:00 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM",
  "9:00 PM", "9:30 PM", "10:00 PM", "10:30 PM", "11:00 PM", "11:30 PM",
];

const PRESETS = [
  "9:00 AM – 10:00 PM",
  "8:00 AM – 11:00 PM",
  "Open 24×7",
];

interface OpeningHoursPickerProps {
  value: string;
  onChange: (val: string) => void;
}

export function OpeningHoursPicker({ value, onChange }: OpeningHoursPickerProps) {
  const isPreset = PRESETS.includes(value);
  const [customMode, setCustomMode] = useState(!isPreset && Boolean(value));

  const parts = value.includes("–") ? value.split("–").map((s) => s.trim()) : [];
  const initialOpen = TIME_OPTIONS.includes(parts[0]) ? parts[0] : "9:00 AM";
  const initialClose = TIME_OPTIONS.includes(parts[1]) ? parts[1] : "10:00 PM";

  const [openTime, setOpenTime] = useState(initialOpen);
  const [closeTime, setCloseTime] = useState(initialClose);

  function selectPreset(preset: string) {
    setCustomMode(false);
    onChange(preset);
  }

  function updateCustom(nextOpen: string, nextClose: string) {
    setOpenTime(nextOpen);
    setCloseTime(nextClose);
    onChange(`${nextOpen} – ${nextClose}`);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => {
          const active = !customMode && value === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => selectPreset(preset)}
              className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors ${
                active
                  ? "bg-[#EDEEF0] border-[#00288E] text-[#00288E]"
                  : "bg-white border-[#C4C5D5] text-[#444653]"
              }`}
            >
              {preset}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setCustomMode(true);
            onChange(`${openTime} – ${closeTime}`);
          }}
          className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors ${
            customMode
              ? "bg-[#EDEEF0] border-[#00288E] text-[#00288E]"
              : "bg-white border-[#C4C5D5] text-[#444653]"
          }`}
        >
          Custom
        </button>
      </div>

      {customMode && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-medium text-[#444653]">Opens at</span>
            <select
              value={openTime}
              onChange={(e) => updateCustom(e.target.value, closeTime)}
              className="w-full rounded-lg border border-[#C4C5D5] bg-white py-1.5 px-2 text-[13px] text-[#191C1E]"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] font-medium text-[#444653]">Closes at</span>
            <select
              value={closeTime}
              onChange={(e) => updateCustom(openTime, e.target.value)}
              className="w-full rounded-lg border border-[#C4C5D5] bg-white py-1.5 px-2 text-[13px] text-[#191C1E]"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
