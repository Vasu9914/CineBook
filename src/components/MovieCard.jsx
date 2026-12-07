import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Clock, ArrowUpRight } from 'lucide-react';

const DEFAULT_POSTER = 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80';

export const MovieCard = ({ movie }) => (
  <Link
    to={`/movies/${movie.id}`}
    className="group bg-zinc-900/60 hover:bg-zinc-900 rounded-xl overflow-hidden border border-white/10 hover:border-white/25 transition-all duration-200 flex flex-col h-full"
  >
    <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-950">
      <img
        src={movie.posterUrl || DEFAULT_POSTER}
        alt={movie.title}
        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

      {movie.rating ? (
        <div className="absolute top-2.5 right-2.5 bg-black/75 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/10 flex items-center space-x-1">
          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
          <span className="text-xs font-semibold text-white">{movie.rating}</span>
        </div>
      ) : (
        <span className="absolute top-2.5 right-2.5 bg-black/75 backdrop-blur-sm px-2 py-0.5 rounded-md border border-emerald-500/30 text-[10px] font-semibold text-emerald-400 uppercase">
          {movie.status || 'ACTIVE'}
        </span>
      )}

      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <span className="bg-black/70 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] font-medium text-zinc-200 border border-white/10 truncate">
          {movie.genre || 'Cinema'}
        </span>
        <span className="bg-black/70 backdrop-blur-sm px-2 py-0.5 rounded text-[11px] font-medium text-zinc-300 border border-white/10 shrink-0">
          {movie.language || 'English'}
        </span>
      </div>
    </div>

    <div className="p-3.5 flex flex-col flex-grow justify-between gap-3">
      <div>
        <h3 className="text-sm sm:text-base font-semibold text-white group-hover:text-red-400 transition-colors line-clamp-1">
          {movie.title}
        </h3>
        <div className="flex items-center text-xs text-zinc-400 mt-1">
          <Clock className="w-3 h-3 mr-1 text-zinc-500" />
          <span>{movie.durationMinutes || 150} min</span>
        </div>
      </div>

      <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-zinc-300 group-hover:text-white">
        <span>Book Tickets</span>
        <ArrowUpRight className="w-4 h-4 text-red-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
      </div>
    </div>
  </Link>
);
