import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Minus, 
  Share2, 
  LayoutGrid, 
  ListFilter, 
  ChevronRight, 
  ChevronLeft,
  Search,
  Settings2,
  Trophy,
  Info,
  Users,
  User as UserIcon,
  LogOut,
  X,
  Camera,
  Loader2,
  Settings as SettingsIcon,
  MessageSquare
} from 'lucide-react';
import { INITIAL_ALBUMS } from './data/initialData';
import { Album, Puzzle, Piece, Inventory } from './types';
import { useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { Community } from './components/Community';
import { Profile } from './components/Profile';
import { Settings } from './components/Settings';
import { Messages } from './components/Messages';
import { scanPuzzleImage } from './services/geminiService';

export default function App() {
  const { user, logout, loading: authLoading } = useAuth();
  const [inventory, setInventory] = useState<Inventory>({});
  const [view, setView] = useState<'albums' | 'puzzles' | 'puzzle' | 'duplicates' | 'auth' | 'community' | 'profile' | 'settings' | 'messages'>('albums');
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false;
  });
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [selectedPuzzle, setSelectedPuzzle] = useState<Puzzle | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPieceForFriends, setSelectedPieceForFriends] = useState<{ id: string; name: string } | null>(null);
  const [friendsWithPiece, setFriendsWithPiece] = useState<{ id: number; username: string; count: number }[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0 });
  const [friendsNeeds, setFriendsNeeds] = useState<{ id: number; username: string; needs_count: number }[]>([]);
  const [friendsHaves, setFriendsHaves] = useState<{ id: number; username: string; haves_count: number }[]>([]);
  const [duplicatesTab, setDuplicatesTab] = useState<'friends-need' | 'i-need'>('friends-need');
  const [selectedFriendUsername, setSelectedFriendUsername] = useState<string | null>(null);

  // Sync dark mode with localStorage and document class
  useEffect(() => {
    localStorage.setItem('darkMode', darkMode.toString());
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const allPuzzles = useMemo(() => {
    const puzzles: { albumId: string; puzzle: Puzzle }[] = [];
    INITIAL_ALBUMS.forEach(album => {
      album.puzzles.forEach(puzzle => {
        puzzles.push({ albumId: album.id, puzzle });
      });
    });
    return puzzles;
  }, []);

  // Load inventory from backend if logged in, otherwise localStorage
  useEffect(() => {
    if (user) {
      fetch('/api/progress')
        .then(res => res.json())
        .then(data => {
          const inv: Inventory = {};
          data.forEach((p: any) => {
            inv[p.piece_id] = p.count;
          });
          setInventory(inv);
        });
    } else {
      const saved = localStorage.getItem('puzzle_inventory');
      if (saved) setInventory(JSON.parse(saved));
    }
  }, [user]);

  // Save to localStorage if not logged in
  useEffect(() => {
    if (!user) {
      localStorage.setItem('puzzle_inventory', JSON.stringify(inventory));
    }
  }, [inventory, user]);

  useEffect(() => {
    if (view === 'duplicates' && user) {
      fetch('/api/friends/needs')
        .then(res => res.json())
        .then(data => setFriendsNeeds(data))
        .catch(err => console.error('Failed to fetch friends needs:', err));

      fetch('/api/friends/haves')
        .then(res => res.json())
        .then(data => setFriendsHaves(data))
        .catch(err => console.error('Failed to fetch friends haves:', err));
    }
  }, [view, user, inventory]);

  const updateCount = async (pieceId: string, delta: number) => {
    const current = inventory[pieceId] || 0;
    const next = Math.max(0, current + delta);
    
    setInventory(prev => ({ ...prev, [pieceId]: next }));

    if (user) {
      // Find album and puzzle IDs for this piece
      let albumId = '';
      let puzzleId = '';
      INITIAL_ALBUMS.forEach(a => {
        a.puzzles.forEach(p => {
          if (p.pieces.some(pc => pc.id === pieceId)) {
            albumId = a.id;
            puzzleId = p.id;
          }
        });
      });

      try {
        await fetch('/api/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ album_id: albumId, puzzle_id: puzzleId, piece_id: pieceId, count: next }),
        });
      } catch (err) {
        console.error('Failed to sync progress:', err);
      }
    }
  };

  const duplicatePieces = useMemo(() => {
    const duplicates: { albumName: string; puzzleName: string; piece: Piece }[] = [];
    INITIAL_ALBUMS.forEach(album => {
      album.puzzles.forEach(puzzle => {
        puzzle.pieces.forEach(piece => {
          const count = inventory[piece.id] || 0;
          if (count > 1) {
            duplicates.push({ albumName: album.name, puzzleName: puzzle.name, piece });
          }
        });
      });
    });
    return duplicates;
  }, [inventory]);

  const filteredAlbums = useMemo(() => {
    if (!searchQuery) return INITIAL_ALBUMS;
    return INITIAL_ALBUMS.filter(a => 
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.puzzles.some(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [searchQuery]);

  const findFriendsWithPiece = async (pieceId: string, puzzleName: string) => {
    if (!user) {
      alert('Please log in to see which friends have this piece!');
      return;
    }
    setSelectedPieceForFriends({ id: pieceId, name: puzzleName });
    setLoadingFriends(true);
    try {
      const res = await fetch(`/api/friends/duplicates/${pieceId}`);
      const data = await res.json();
      setFriendsWithPiece(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleScan = async (e: React.ChangeEvent<HTMLInputElement>, targetPuzzle?: Puzzle) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    setIsScanning(true);
    setScanProgress({ current: 0, total: files.length });
    
    const newInventory = { ...inventory };
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < files.length; i++) {
      setScanProgress(prev => ({ ...prev, current: i + 1 }));
      const file = files[i];
      
      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const result = await scanPuzzleImage(base64);
        
        // Find the puzzle
        let puzzleToUpdate: Puzzle | undefined = targetPuzzle;
        let albumId: string | undefined = selectedAlbum?.id;

        if (!puzzleToUpdate) {
          // Try to find by name
          const match = allPuzzles.find(p => 
            p.puzzle.name.toLowerCase().replace(/['"]/g, '') === result.puzzleName.toLowerCase().replace(/['"]/g, '')
          );
          if (match) {
            puzzleToUpdate = match.puzzle;
            albumId = match.albumId;
          }
        }

        if (puzzleToUpdate) {
          result.pieces.forEach(p => {
            if (p.index < puzzleToUpdate!.pieces.length) {
              const piece = puzzleToUpdate!.pieces[p.index];
              newInventory[piece.id] = p.count;
              
              // Sync with backend if logged in
              if (user) {
                fetch('/api/progress', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                    album_id: albumId, 
                    puzzle_id: puzzleToUpdate!.id, 
                    piece_id: piece.id, 
                    count: p.count 
                  }),
                });
              }
            }
          });
          successCount++;
        } else {
          console.warn(`Could not find puzzle: ${result.puzzleName}`);
          failCount++;
        }
      } catch (err) {
        console.error(`Failed to scan file ${i + 1}:`, err);
        failCount++;
      }
    }

    setInventory(newInventory);
    setIsScanning(false);
    
    if (successCount > 0) {
      alert(`Scan complete! Successfully updated ${successCount} puzzles.${failCount > 0 ? ` Failed to identify ${failCount} images.` : ''}`);
    } else if (failCount > 0) {
      alert(`Failed to identify any puzzles in the ${failCount} images provided.`);
    }
  };

  const renderStars = (count: number) => {
    return (
      <div className="flex gap-0.5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="w-2 h-2 rounded-full bg-yellow-400 shadow-[0_0_4px_rgba(250,204,21,0.6)]" />
        ))}
      </div>
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F4] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F4] dark:bg-zinc-950 text-[#1A1A1A] dark:text-white font-sans selection:bg-emerald-100 dark:selection:bg-emerald-900/30 transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-b border-black/5 dark:border-white/5 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('albums')}>
              <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20">
                <Share2 className="text-white w-6 h-6" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold tracking-tight">Puzzle Share</h1>
                <p className="text-[10px] uppercase tracking-widest text-black/40 dark:text-white/40 font-semibold">Inventory Tracker</p>
              </div>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              <button 
                onClick={() => setView('albums')}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${view === 'albums' || view === 'puzzle' || view === 'puzzles' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'text-black/40 dark:text-white/40 hover:bg-black/5 dark:hover:bg-white/5 hover:text-black dark:hover:text-white'}`}
              >
                Albums
              </button>
              <button 
                onClick={() => setView('community')}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${view === 'community' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'text-black/40 dark:text-white/40 hover:bg-black/5 dark:hover:bg-white/5 hover:text-black dark:hover:text-white'}`}
              >
                Community
              </button>
              <button 
                onClick={() => setView('duplicates')}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${view === 'duplicates' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'text-black/40 dark:text-white/40 hover:bg-black/5 dark:hover:bg-white/5 hover:text-black dark:hover:text-white'}`}
              >
                Trading Hub
              </button>
              <button 
                onClick={() => setView('messages')}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${view === 'messages' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'text-black/40 dark:text-white/40 hover:bg-black/5 dark:hover:bg-white/5 hover:text-black dark:hover:text-white'}`}
              >
                Messages
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 mr-2">
              <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-sm font-bold text-sm">
                <input 
                  type="file" 
                  accept="image/*" 
                  multiple 
                  className="hidden" 
                  onChange={(e) => handleScan(e)}
                  disabled={isScanning}
                />
                {isScanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Scanning {scanProgress.current}/{scanProgress.total}</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-4 h-4" />
                    <span>Scan Puzzles</span>
                  </>
                )}
              </label>
            </div>

            {/* Mobile Scan Button */}
            <label className="sm:hidden cursor-pointer p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-emerald-600 transition-colors relative">
              <input 
                type="file" 
                accept="image/*" 
                multiple 
                className="hidden" 
                onChange={(e) => handleScan(e)}
                disabled={isScanning}
              />
              {isScanning ? (
                <div className="relative">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-[8px] w-3 h-3 flex items-center justify-center rounded-full font-bold">
                    {scanProgress.current}
                  </span>
                </div>
              ) : (
                <Camera className="w-6 h-6" />
              )}
            </label>

            <button 
              onClick={() => setView('profile')}
              className={`p-2 rounded-full transition-colors ${view === 'profile' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' : 'hover:bg-black/5 dark:hover:bg-white/5 text-black/40 dark:text-white/40'}`}
            >
              <UserIcon className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 pb-24 md:pb-8">
        <AnimatePresence mode="wait">
          {view === 'auth' && !user && (
            <motion.div
              key="auth"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Auth />
            </motion.div>
          )}

          {view === 'community' && (
            <motion.div
              key="community"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Community currentUserInventory={inventory} />
            </motion.div>
          )}

          {view === 'profile' && user && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Profile 
                onSettings={() => setView('settings')} 
                currentUserInventory={inventory}
                initialFriendUsername={selectedFriendUsername}
                onClearInitialFriend={() => setSelectedFriendUsername(null)}
              />
            </motion.div>
          )}

          {view === 'profile' && !user && (
            <motion.div
              key="auth-profile"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Auth />
            </motion.div>
          )}

          {view === 'settings' && (
            <Settings 
              darkMode={darkMode} 
              setDarkMode={setDarkMode} 
              onBack={() => setView('profile')} 
            />
          )}

          {view === 'messages' && (
            <motion.div
              key="messages"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Messages />
            </motion.div>
          )}

          {view === 'albums' && (
            <motion.div
              key="albums"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/30" />
                <input 
                  type="text"
                  placeholder="Search albums or puzzles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 rounded-2xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all shadow-sm dark:text-white"
                />
              </div>

              {/* Album List */}
              <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-black/40 dark:text-white/40 px-1">Your Albums</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredAlbums.map(album => (
                    <button 
                      key={album.id} 
                      onClick={() => {
                        setSelectedAlbum(album);
                        setView('puzzles');
                      }}
                      className="w-full bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 overflow-hidden shadow-sm p-6 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-all group active:scale-[0.98] hover:shadow-md"
                    >
                      <div className="text-left">
                        <h3 className="font-bold text-lg dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{album.name}</h3>
                        <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-wider mt-1">
                          {album.puzzles.length} Puzzles
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/40 transition-colors">
                          <ChevronRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {view === 'puzzles' && selectedAlbum && (
            <motion.div
              key="puzzles"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <button 
                onClick={() => setView('albums')}
                className="flex items-center gap-2 text-sm font-bold text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to Albums
              </button>

              <div className="space-y-4">
                <div className="px-1">
                  <h2 className="text-2xl font-black tracking-tight dark:text-white">{selectedAlbum.name}</h2>
                  <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">Select a Puzzle</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedAlbum.puzzles.map(puzzle => {
                    const totalPieces = puzzle.pieces.length;
                    const ownedCount = puzzle.pieces.filter(p => (inventory[p.id] || 0) > 0).length;
                    const progress = (ownedCount / totalPieces) * 100;

                    return (
                      <button
                        key={puzzle.id}
                        onClick={() => {
                          setSelectedPuzzle(puzzle);
                          setView('puzzle');
                        }}
                        className="w-full p-6 bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-all group shadow-sm hover:shadow-md"
                      >
                        <div className="flex-1 text-left">
                          <p className="font-bold text-lg dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{puzzle.name}</p>
                          <div className="mt-3 flex items-center gap-3">
                            <div className="flex-1 h-2 bg-black/5 dark:bg-white/10 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-black text-black/40 dark:text-white/40 tabular-nums">
                              {ownedCount}/{totalPieces}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-black/20 dark:text-white/20 group-hover:text-emerald-400 transition-all group-hover:translate-x-1 ml-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {view === 'puzzle' && selectedPuzzle && (
            <motion.div
              key="puzzle"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <button 
                onClick={() => setView('puzzles')}
                className="flex items-center gap-2 text-sm font-bold text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to Puzzles
              </button>

              <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-black tracking-tight dark:text-white">{selectedPuzzle.name}</h2>
                      <label className="cursor-pointer p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors">
                        <input 
                          type="file" 
                          accept="image/*" 
                          multiple
                          className="hidden" 
                          onChange={(e) => handleScan(e, selectedPuzzle)}
                          disabled={isScanning}
                        />
                        {isScanning ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Camera className="w-5 h-5" />
                        )}
                      </label>
                    </div>
                    <p className="text-xs text-black/40 dark:text-white/40 font-medium uppercase tracking-wider mt-1">{selectedAlbum?.name}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-50 dark:bg-yellow-900/10 rounded-2xl flex items-center justify-center border border-yellow-100 dark:border-yellow-900/20">
                    <Trophy className="text-yellow-600 dark:text-yellow-400 w-6 h-6" />
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                  {selectedPuzzle.pieces.map((piece, index) => {
                    const count = inventory[piece.id] || 0;
                    return (
                      <div 
                        key={piece.id}
                        className={`relative aspect-square rounded-2xl border transition-all duration-300 flex flex-col items-center justify-center gap-1 overflow-hidden group
                          ${count > 0 
                            ? 'bg-white dark:bg-zinc-800 border-emerald-100 dark:border-emerald-900/30 shadow-sm' 
                            : 'bg-black/[0.02] dark:bg-white/[0.02] border-dashed border-black/10 dark:border-white/10 opacity-60'
                          }`}
                      >
                        <div className="absolute top-2 left-2">
                          {renderStars(piece.stars)}
                        </div>
                        
                        <button 
                          onClick={() => findFriendsWithPiece(piece.id, selectedPuzzle.name)}
                          className="w-10 h-10 bg-black/5 dark:bg-white/5 rounded-lg flex items-center justify-center hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors group/icon"
                          title="Find friends with this piece"
                        >
                          <LayoutGrid className={`w-6 h-6 ${count > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-black/10 dark:text-white/10'} group-hover/icon:text-emerald-600 dark:group-hover/icon:text-emerald-400`} />
                        </button>
                        
                        <div className="flex items-center gap-2 mt-1">
                          <button 
                            onClick={() => updateCount(piece.id, -1)}
                            className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-md transition-colors"
                          >
                            <Minus className="w-3 h-3 text-black/40 dark:text-white/40" />
                          </button>
                          <span className={`text-xs font-black tabular-nums ${count > 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-black/60 dark:text-white/60'}`}>
                            {count}
                          </span>
                          <button 
                            onClick={() => updateCount(piece.id, 1)}
                            className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-md transition-colors"
                          >
                            <Plus className="w-3 h-3 text-black/40 dark:text-white/40" />
                          </button>
                        </div>

                        {count > 1 && (
                          <div className="absolute bottom-0 right-0 bg-emerald-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-tl-lg shadow-sm">
                            +{count - 1}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-emerald-100 dark:border-emerald-900/20 flex gap-3">
                <Info className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                  Pieces with a <span className="font-bold text-emerald-900 dark:text-emerald-200">+ number</span> are duplicates that you can share with your friends.
                </p>
              </div>
            </motion.div>
          )}

          {view === 'duplicates' && (
            <motion.div
              key="duplicates"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <button 
                  onClick={() => setView('albums')}
                  className="flex items-center gap-2 text-sm font-bold text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
                <h2 className="text-lg font-black tracking-tight dark:text-white">Trading Hub</h2>
              </div>

              {/* Tabs */}
              <div className="flex bg-black/5 dark:bg-white/5 p-1 rounded-2xl">
                <button 
                  onClick={() => setDuplicatesTab('friends-need')}
                  className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${
                    duplicatesTab === 'friends-need' 
                      ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                      : 'text-black/40 dark:text-white/40 hover:text-black/60 dark:hover:text-white/60'
                  }`}
                >
                  Friends Need
                </button>
                <button 
                  onClick={() => setDuplicatesTab('i-need')}
                  className={`flex-1 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${
                    duplicatesTab === 'i-need' 
                      ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                      : 'text-black/40 dark:text-white/40 hover:text-black/60 dark:hover:text-white/60'
                  }`}
                >
                  I Need
                </button>
              </div>

              {duplicatesTab === 'friends-need' ? (
                friendsNeeds.length === 0 ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-12 text-center space-y-4 shadow-sm">
                    <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
                      <Users className="w-8 h-8 text-black/20 dark:text-white/20" />
                    </div>
                    <div>
                      <p className="font-bold text-black/60 dark:text-white/60">No friends need pieces!</p>
                      <p className="text-xs text-black/40 dark:text-white/40 mt-1">Your friends currently have all the pieces you have duplicates of.</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {friendsNeeds.map(friend => (
                      <div 
                        key={friend.id}
                        className="bg-white dark:bg-zinc-900 rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <button 
                          onClick={() => {
                            setSelectedFriendUsername(friend.username);
                            setView('profile');
                          }}
                          className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform shadow-sm"
                          title={`View ${friend.username}'s puzzles`}
                        >
                          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 uppercase">{friend.username[0]}</span>
                        </button>
                        <div className="flex-1 min-w-0">
                          <button 
                            onClick={() => {
                              setSelectedFriendUsername(friend.username);
                              setView('profile');
                            }}
                            className="font-bold text-lg truncate dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          >
                            {friend.username}
                          </button>
                          <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-0.5">Needs {friend.needs_count} of your pieces</p>
                        </div>
                        <button 
                          onClick={() => setView('messages')}
                          className="bg-emerald-600 text-white text-[10px] font-black px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors"
                        >
                          MESSAGE
                        </button>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                friendsHaves.length === 0 ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-12 text-center space-y-4 shadow-sm">
                    <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
                      <Search className="w-8 h-8 text-black/20 dark:text-white/20" />
                    </div>
                    <div>
                      <p className="font-bold text-black/60 dark:text-white/60">No pieces found!</p>
                      <p className="text-xs text-black/40 dark:text-white/40 mt-1">None of your friends have duplicates of pieces you're missing.</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {friendsHaves.map(friend => (
                      <div 
                        key={friend.id}
                        className="bg-white dark:bg-zinc-900 rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <button 
                          onClick={() => {
                            setSelectedFriendUsername(friend.username);
                            setView('profile');
                          }}
                          className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform shadow-sm"
                          title={`View ${friend.username}'s puzzles`}
                        >
                          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 uppercase">{friend.username[0]}</span>
                        </button>
                        <div className="flex-1 min-w-0">
                          <button 
                            onClick={() => {
                              setSelectedFriendUsername(friend.username);
                              setView('profile');
                            }}
                            className="font-bold text-lg truncate dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          >
                            {friend.username}
                          </button>
                          <p className="text-xs font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-0.5">Has {friend.haves_count} pieces you need</p>
                        </div>
                        <button 
                          onClick={() => setView('messages')}
                          className="bg-emerald-600 text-white text-[10px] font-black px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors"
                        >
                          MESSAGE
                        </button>
                      </div>
                    ))}
                  </div>
                )
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Nav (Mobile Only) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-t border-black/5 dark:border-white/5 px-6 py-4 z-50">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button 
            onClick={() => setView('albums')}
            className={`flex flex-col items-center gap-1 transition-colors ${view === 'albums' || view === 'puzzle' || view === 'puzzles' ? 'text-emerald-600' : 'text-black/30 dark:text-white/30 hover:text-black/60 dark:hover:text-white/60'}`}
          >
            <LayoutGrid className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Albums</span>
          </button>
          
          <button 
            onClick={() => setView('community')}
            className={`flex flex-col items-center gap-1 transition-colors ${view === 'community' ? 'text-emerald-600' : 'text-black/30 dark:text-white/30 hover:text-black/60 dark:hover:text-white/60'}`}
          >
            <Users className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Community</span>
          </button>

          <button 
            onClick={() => setView('duplicates')}
            className={`flex flex-col items-center gap-1 transition-colors ${view === 'duplicates' ? 'text-emerald-600' : 'text-black/30 dark:text-white/30 hover:text-black/60 dark:hover:text-white/60'}`}
          >
            <div className="relative">
              <Share2 className="w-6 h-6" />
              {duplicatePieces.length > 0 && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-zinc-900" />
              )}
            </div>
            <span className="text-[10px] font-bold uppercase tracking-tighter">Shareable</span>
          </button>

          <button 
            onClick={() => setView('profile')}
            className={`flex flex-col items-center gap-1 transition-colors ${view === 'profile' || view === 'auth' ? 'text-emerald-600' : 'text-black/30 dark:text-white/30 hover:text-black/60 dark:hover:text-white/60'}`}
          >
            <UserIcon className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Profile</span>
          </button>

          <button 
            onClick={() => setView('messages')}
            className={`flex flex-col items-center gap-1 transition-colors ${view === 'messages' ? 'text-emerald-600' : 'text-black/30 dark:text-white/30 hover:text-black/60 dark:hover:text-white/60'}`}
          >
            <MessageSquare className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">Messages</span>
          </button>
        </div>
      </nav>

      {/* Friends with Piece Modal */}
      <AnimatePresence>
        {selectedPieceForFriends && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPieceForFriends(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, y: 100, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 100, scale: 0.95 }}
              className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-t-[2rem] sm:rounded-[2rem] p-6 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-black tracking-tight dark:text-white">Friends with this piece</h3>
                  <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">{selectedPieceForFriends.name}</p>
                </div>
                <button 
                  onClick={() => setSelectedPieceForFriends(null)}
                  className="p-2 bg-black/5 dark:bg-white/5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5 dark:text-white" />
                </button>
              </div>

              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                {loadingFriends ? (
                  <div className="flex justify-center py-12">
                    <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : friendsWithPiece.length === 0 ? (
                  <div className="text-center py-12 space-y-4">
                    <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
                      <Users className="w-8 h-8 text-black/10 dark:text-white/10" />
                    </div>
                    <p className="text-sm text-black/40 dark:text-white/40 font-medium">None of your friends have a duplicate of this piece yet.</p>
                  </div>
                ) : (
                  friendsWithPiece.map(friend => (
                    <div 
                      key={friend.id}
                      className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-emerald-100 dark:border-emerald-900/20 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            setSelectedFriendUsername(friend.username);
                            setSelectedPieceForFriends(null);
                            setView('profile');
                          }}
                          className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-900/20 hover:scale-110 active:scale-95 transition-transform shadow-sm"
                          title={`View ${friend.username}'s puzzles`}
                        >
                          <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 uppercase">{friend.username[0]}</span>
                        </button>
                        <div>
                          <button 
                            onClick={() => {
                              setSelectedFriendUsername(friend.username);
                              setSelectedPieceForFriends(null);
                              setView('profile');
                            }}
                            className="font-bold dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          >
                            {friend.username}
                          </button>
                          <p className="text-[10px] font-black text-emerald-600/60 dark:text-emerald-400/60 uppercase tracking-widest">Has {friend.count - 1} extra</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          setSelectedFriendUsername(friend.username);
                          setSelectedPieceForFriends(null);
                          setView('profile');
                        }}
                        className="bg-emerald-600 text-white text-[10px] font-black px-4 py-2 rounded-xl hover:bg-emerald-700 transition-colors"
                      >
                        VIEW PROFILE
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

