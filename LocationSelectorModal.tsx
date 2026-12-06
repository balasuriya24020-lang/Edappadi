import React from 'react';
import { Check, Clock, MapPin, X } from 'lucide-react';
import { formatINR } from '../lib/api';
import type { LocationItem } from '../types';
import { TownArtIcon } from './CategoryIcons';

interface LocationSelectorModalProps {
  open: boolean;
  locations: LocationItem[];
  selectedLocationId: number | null;
  canClose: boolean;
  onSelect: (loc: LocationItem) => void;
  onClose: () => void;
}

export const LocationSelectorModal: React.FC<LocationSelectorModalProps> = ({
  open,
  locations,
  selectedLocationId,
  canClose,
  onSelect,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      onClick={() => canClose && onClose()}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white border border-[#DCE6DC] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#14532D] px-6 py-5 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="EDAPPADI EXPRESS Logo"
              className="w-12 h-12 rounded-2xl bg-white p-1 object-contain shrink-0"
            />
            <div>
              <h2 className="text-lg font-bold leading-tight">Select Your Delivery Town</h2>
              <p className="text-xs text-[#FEF08A] mt-0.5">
                உங்கள் டெலிவரி ஊரைத் தேர்ந்தெடுக்கவும் · 5 Tamil Nadu Service Zones
              </p>
            </div>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close location modal"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-white/80 hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[72vh] overflow-y-auto">
          {locations.map((loc) => {
            const isSelected = loc.id === selectedLocationId;
            const isAvailable = loc.is_active === 1;
            return (
              <button
                key={loc.id}
                type="button"
                disabled={!isAvailable}
                onClick={() => onSelect(loc)}
                className={`text-left rounded-2xl border p-4 transition-all flex items-start gap-3.5 ${
                  !isAvailable
                    ? 'bg-[#F5F6F5] border-[#E5E7EB] opacity-65 cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#F0FDF4] border-[#15803D] ring-2 ring-[#15803D]/25'
                    : 'bg-white border-[#DCE6DC] hover:border-[#15803D] hover:bg-[#FAFDF9]'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-[#F4F8F3] border border-[#E2ECE2] flex items-center justify-center shrink-0">
                  <TownArtIcon iconKey={loc.icon_key} className="w-8 h-8" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#111C14] text-base leading-tight">
                        {loc.name_en}
                      </div>
                      <div className="text-xs font-medium text-[#15803D]">{loc.name_ta}</div>
                    </div>
                    {isSelected && isAvailable && (
                      <span className="w-6 h-6 rounded-full bg-[#15803D] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#4B5E4F] mt-1.5 line-clamp-2">{loc.description_en}</p>

                  {isAvailable ? (
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-[#2D3D31] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#15803D]" />
                        {loc.estimated_minutes}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Fee {formatINR(loc.delivery_charge)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#15803D]">
                        Free above {formatINR(loc.free_delivery_above)}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C]">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Temporarily Unavailable in this Town</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
