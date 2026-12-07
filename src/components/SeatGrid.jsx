import React from 'react';
import { Check } from 'lucide-react';

const LEGEND_ITEMS = [
  { label: 'Available', box: 'bg-zinc-800 border-zinc-600' },
  { label: 'Premium', box: 'bg-amber-950/50 border-amber-500/70' },
  { label: 'Selected', box: 'bg-red-600 border-red-500', icon: true },
  { label: 'Held', box: 'bg-amber-500/20 border-amber-500/50' },
  { label: 'Booked', box: 'bg-zinc-900 border-zinc-800 opacity-40' },
];

export const SeatGrid = ({ seats = [], selectedSeats = [], onToggleSeat, basePrice = 250 }) => {
  const rowsMap = {};
  seats.forEach((seat) => {
    const row = seat.rowName || seat.seatNumber[0];
    if (!rowsMap[row]) rowsMap[row] = [];
    rowsMap[row].push(seat);
  });

  const rowKeys = Object.keys(rowsMap).sort();
  const premiumPrice = Math.round(basePrice * 1.2);
  const firstPremiumRow = rowKeys.find((r) => rowsMap[r].some((s) => s.category === 'PREMIUM' || r >= 'I'));

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      {/* Screen */}
      <div className="w-full max-w-xl mb-8 flex flex-col items-center">
        <div className="w-full h-5 border-t-2 border-zinc-300/70 rounded-t-[100%] bg-gradient-to-b from-white/10 to-transparent" />
        <span className="text-[10px] font-semibold text-zinc-500 tracking-[0.35em] uppercase -mt-1">
          Screen
        </span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center items-center gap-4 sm:gap-6 mb-7 bg-zinc-900/60 px-5 py-2.5 rounded-lg border border-white/10 text-xs">
        {LEGEND_ITEMS.map(({ label, box, icon }) => (
          <div key={label} className="flex items-center space-x-2">
            <div className={`w-4 h-4 rounded-t-md rounded-b-sm border flex items-center justify-center ${box}`}>
              {icon && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
            </div>
            <span className="text-zinc-300 font-medium">{label}</span>
          </div>
        ))}
      </div>

      {/* Seat Grid */}
      <div className="overflow-x-auto w-full pb-4">
        <div className="flex flex-col space-y-2.5 min-w-[500px] w-max mx-auto">
          {rowKeys.map((rowKey, idx) => {
            const rowSeats = [...rowsMap[rowKey]].sort((a, b) => a.columnNumber - b.columnNumber);
            const isFirstStandard = idx === 0 && rowKey !== firstPremiumRow;
            const isFirstPremium = rowKey === firstPremiumRow;

            return (
              <React.Fragment key={rowKey}>
                {isFirstStandard && (
                  <div className="text-[10px] font-semibold tracking-widest uppercase text-zinc-500 text-center pb-1">
                    Standard · ₹{basePrice}
                  </div>
                )}
                {isFirstPremium && (
                  <div className="text-[10px] font-semibold tracking-widest uppercase text-amber-400/90 text-center pt-3 pb-1 border-t border-white/10">
                    Premium · ₹{premiumPrice}
                  </div>
                )}

                <div className="flex items-center justify-center space-x-2 sm:space-x-3">
                  <span className="w-5 text-center font-semibold text-xs text-zinc-500 select-none">
                    {rowKey}
                  </span>

                  <div className="flex items-center space-x-1.5 sm:space-x-2">
                    {rowSeats.map((seat) => {
                      const isSelected = selectedSeats.includes(seat.seatNumber);
                      const isBooked = seat.status === 'BOOKED' || seat.status === 'TAKEN' || seat.status === 'OCCUPIED';
                      const isHeld = seat.status === 'HELD' || seat.status === 'RESERVED' || Boolean(seat.reservedUntil);
                      const isPremium = seat.category === 'PREMIUM' || rowKey >= 'I';
                      const hasAisleRight = seat.columnNumber === 4 || seat.columnNumber === 8;

                      const seatClasses = isBooked
                        ? 'bg-zinc-900 border-zinc-800 text-zinc-700 cursor-not-allowed opacity-40'
                        : isSelected
                          ? 'bg-red-600 border-red-400 text-white'
                          : isHeld
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 cursor-not-allowed opacity-75'
                            : isPremium
                              ? 'bg-amber-950/40 border-amber-500/60 text-amber-200 hover:bg-amber-500 hover:text-black hover:border-amber-400'
                              : 'bg-zinc-800/90 border-zinc-600/80 text-zinc-300 hover:bg-zinc-700 hover:text-white hover:border-zinc-400';

                      return (
                        <React.Fragment key={seat.seatNumber}>
                          <button
                            disabled={isBooked || isHeld}
                            onClick={() => onToggleSeat(seat.seatNumber)}
                            title={`${seat.seatNumber} (${isPremium ? 'Premium' : 'Standard'}) · ₹${isPremium ? premiumPrice : basePrice}`}
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-t-lg rounded-b-sm border border-b-2 text-[11px] font-semibold transition-colors flex items-center justify-center select-none ${seatClasses}`}
                          >
                            {isSelected ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : seat.columnNumber}
                          </button>

                          {hasAisleRight && <div className="w-4 sm:w-6" />}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  <span className="w-5 text-center font-semibold text-xs text-zinc-500 select-none">
                    {rowKey}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
