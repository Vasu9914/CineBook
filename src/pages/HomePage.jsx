import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { movieApi } from '../api/movieApi';
import { theatreApi } from '../api/theatreApi';
import { MovieCard } from '../components/MovieCard';
import { Search, MapPin, Ticket, Star, Filter } from 'lucide-react';

export const HomePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKeyword = searchParams.get('search') || '';

  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState('Surat');
  const [selectedGenre, setSelectedGenre] = useState('All');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        let movieData;
        if (searchKeyword) {
          movieData = await movieApi.searchMovies(searchKeyword);
        } else {
          movieData = await movieApi.getMovies();
        }
        setMovies(movieData.content || movieData || []);

        const theatreData = await theatreApi.getTheatres(selectedCity);
        setTheatres(theatreData.content || theatreData || []);
      } catch (err) {
        console.error('Error loading home page data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [searchKeyword, selectedCity]);

  const featuredMovie = movies.find((m) => m.title === 'Interstellar') || movies[0];

  const genres = ['All', 'Sci-Fi', 'Action', 'Biography', 'Comedy', 'Animation'];

  const filteredMovies = movies.filter((movie) => {
    if (selectedGenre === 'All') return true;
    return movie.genre?.toLowerCase().includes(selectedGenre.toLowerCase());
  });

  return (
    <div className="space-y-12 pb-16">
      
      {/* Featured Hero Banner */}
      {featuredMovie && !searchKeyword && (
        <div className="relative rounded-xl overflow-hidden border border-white/10 bg-zinc-950">
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-transparent z-10" />
          
          <img
            src={featuredMovie.bannerUrl || featuredMovie.posterUrl}
            alt={featuredMovie.title}
            className="w-full h-[360px] sm:h-[420px] object-cover object-center opacity-55"
          />

          <div className="absolute inset-0 z-20 flex items-center p-6 sm:p-10">
            <div className="max-w-xl space-y-4">
              <div className="flex items-center space-x-2.5">
                <span className="bg-red-600 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded uppercase tracking-wider">
                  Featured
                </span>
                <span className="flex items-center text-xs font-semibold text-amber-300 bg-black/60 px-2 py-0.5 rounded border border-white/10">
                  <Star className="w-3 h-3 mr-1 fill-amber-400 text-amber-400" />
                  {featuredMovie.rating} / 10
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
                {featuredMovie.title}
              </h1>

              <p className="text-xs sm:text-sm text-zinc-300 font-medium space-x-2">
                <span>{featuredMovie.language}</span>
                <span>·</span>
                <span>{featuredMovie.durationMinutes} min</span>
                <span>·</span>
                <span>{featuredMovie.genre}</span>
              </p>

              <p className="text-sm text-zinc-400 line-clamp-2 sm:line-clamp-3 leading-relaxed">
                {featuredMovie.description}
              </p>

              <div className="pt-2 flex items-center space-x-3">
                <Link
                  to={`/movies/${featuredMovie.id}`}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-semibold text-sm rounded-lg flex items-center space-x-2 transition-colors"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Book Tickets</span>
                </Link>
                
                <Link
                  to={`/movies/${featuredMovie.id}`}
                  className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-zinc-200 font-medium text-sm rounded-lg border border-white/10 transition-colors"
                >
                  Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter & City Selector Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-zinc-900/60 p-3.5 rounded-xl border border-white/10">
        
        {/* City Selector */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <MapPin className="w-4 h-4 text-red-500" />
          <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">City:</span>
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="bg-zinc-950 border border-white/10 text-white text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-white/30 font-medium"
          >
            <option value="Surat">Surat</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi">Delhi</option>
            <option value="Bangalore">Bangalore</option>
          </select>
        </div>

        {/* Genre Pill Filter */}
        <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 no-scrollbar">
          <Filter className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          {genres.map((genre) => (
            <button
              key={genre}
              onClick={() => setSelectedGenre(genre)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors shrink-0 ${
                selectedGenre === genre
                  ? 'bg-red-600 text-white'
                  : 'bg-zinc-950 text-zinc-300 border border-white/10 hover:border-white/25'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      {/* Section Header */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                {searchKeyword ? `Search results for "${searchKeyword}"` : 'Now Showing'}
              </h2>
              {!loading && (
                <span className="text-xs font-medium text-zinc-400 bg-zinc-900 border border-white/10 px-2 py-0.5 rounded-md">
                  {filteredMovies.length}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-1">Select a movie to view showtimes and reserve seats</p>
          </div>

          {searchKeyword && (
            <button
              onClick={() => setSearchParams({})}
              className="text-xs text-red-400 hover:underline font-medium"
            >
              Clear Search
            </button>
          )}
        </div>

        {/* Movies Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-zinc-900/60 border border-white/10 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[2/3] bg-zinc-800/60" />
                <div className="p-3.5 space-y-2">
                  <div className="h-4 bg-zinc-800 rounded w-3/4" />
                  <div className="h-3 bg-zinc-800/70 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredMovies.length === 0 ? (
          <div className="text-center py-16 bg-zinc-900/50 rounded-xl border border-white/10 space-y-3">
            <Search className="w-10 h-10 text-zinc-600 mx-auto" />
            <p className="text-base font-semibold text-zinc-300">No movies found</p>
            <p className="text-xs text-zinc-500">Try changing your search keywords or genre filter</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            {filteredMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        )}
      </div>

      {/* Popular Theatres Section */}
      <div id="theatres" className="pt-6 border-t border-white/10">
        <h2 className="text-xl font-bold text-white tracking-tight mb-4">
          Popular Cinemas in {selectedCity}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {theatres.map((theatre) => (
            <div key={theatre.id} className="bg-zinc-900/60 p-5 rounded-xl border border-white/10 space-y-2.5">
              <div className="flex justify-between items-start">
                <h3 className="text-base font-semibold text-white">{theatre.name}</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {theatre.status}
                </span>
              </div>
              <p className="text-xs text-zinc-400">{theatre.address}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {theatre.facilities?.map((f) => (
                  <span key={f} className="text-[10px] bg-zinc-950 border border-white/10 px-2 py-0.5 rounded text-zinc-300">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
