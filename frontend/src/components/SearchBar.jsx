import React, { useState } from 'react';

export default function SearchBar({
  searchQuery = '',
  setSearchQuery,
  user,
  onLogout,
  renderMode = 'both',
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const initial = user?.name ? user.name.charAt(0).toUpperCase() : 'T';

  const searchInput = (
    <div className="relative z-[1300] w-72 sm:w-96 flex items-center bg-[#0E161E]/95 backdrop-blur-md border border-slate-700/60 rounded-2xl px-5 py-3.5 shadow-2xl focus-within:border-[#24B47E]/70 transition-colors">
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
        placeholder="¿Algún lugar que buscar?"
        className="w-full bg-transparent text-base sm:text-lg text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none"
      />
      {searchQuery ? (
        <button
          type="button"
          onClick={() => setSearchQuery && setSearchQuery('')}
          title="Borrar búsqueda"
          className="text-xs text-[#94A3B8] hover:text-white ml-2 cursor-pointer"
        >
          ✕
        </button>
      ) : (
        <svg
          className="w-5 h-5 text-[#94A3B8] ml-3 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          viewBox="0 0 24 24"
        >
          <circle cx="11" cy="11" r="8" />
          <path strokeLinecap="round" d="m21 21-4.35-4.35" />
        </svg>
      )}
    </div>
  );

  const avatarMenu = (
    <div className="relative z-[1300]">
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        title={user?.name || 'Usuario'}
        className="w-14 h-14 shrink-0 rounded-2xl bg-[#24B47E] hover:bg-[#1ea06f] text-white font-bold text-lg flex items-center justify-center shadow-2xl transition-colors cursor-pointer"
      >
        {initial}
      </button>

      {menuOpen && (
        <div className="absolute right-0 mt-2.5 w-52 bg-[#0E161E] border border-slate-700/80 rounded-2xl p-2.5 shadow-2xl">
          <p className="px-3 py-2 text-sm text-[#94A3B8] truncate border-b border-slate-800">
            {user?.email || user?.name || 'Sesión activa'}
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="w-full text-left px-3 py-2.5 mt-1 text-sm font-medium text-red-400 hover:bg-[#18232E] rounded-xl transition-colors cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );

  if (renderMode === 'searchOnly') return searchInput;
  if (renderMode === 'avatarOnly') return avatarMenu;

  return (
    <div className="flex items-center gap-3.5">
      {searchInput}
      {avatarMenu}
    </div>
  );
}