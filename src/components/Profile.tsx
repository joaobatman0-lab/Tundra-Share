import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, ChevronRight, LogOut, User as UserIcon, Hash, Trophy, LayoutGrid, UserPlus, Search, Check, X, Clock, ChevronLeft, ListFilter, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { INITIAL_ALBUMS } from '../data/initialData';
import { Album, Puzzle, Piece } from '../types';

interface User {
  id: number;
  username: string;
}

interface FriendRequest {
  sender_id: number;
  receiver_id: number;
  sender_username: string;
}

interface Community {
  id: number;
  name: string;
  invite_code: string;
}

interface UserProfile {
  user: User;
  progress: { album_id: string; puzzle_id: string; piece_id: string; count: number }[];
}

interface ProfileProps {
  onSettings?: () => void;
  currentUserInventory?: Record<string, number>;
  initialFriendUsername?: string | null;
  onClearInitialFriend?: () => void;
}

export function Profile({ 
  onSettings, 
  currentUserInventory = {}, 
  initialFriendUsername,
  onClearInitialFriend 
}: ProfileProps) {
  const { user, logout } = useAuth();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendRequest[]>([]);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFriend, setSelectedFriend] = useState<UserProfile | null>(null);
  const [selectedFriendAlbum, setSelectedFriendAlbum] = useState<Album | null>(null);
  const [selectedFriendPuzzle, setSelectedFriendPuzzle] = useState<Puzzle | null>(null);
  const [friendView, setFriendView] = useState<'albums' | 'puzzles' | 'puzzle' | 'duplicates'>('albums');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  useEffect(() => {
    if (initialFriendUsername) {
      viewFriendProfile(initialFriendUsername);
      if (onClearInitialFriend) onClearInitialFriend();
    }
  }, [initialFriendUsername]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [commRes, friendsRes, requestsRes] = await Promise.all([
        fetch('/api/communities'),
        fetch('/api/friends'),
        fetch('/api/friends/requests')
      ]);
      const commData = await commRes.json();
      const friendsData = await friendsRes.json();
      const requestsData = await requestsRes.json();
      setCommunities(commData);
      setFriends(friendsData);
      setPendingRequests(requestsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSearchResults(data);
    } catch (err) {
      console.error(err);
    }
  };

  const sendRequest = async (receiverId: number) => {
    setError('');
    try {
      const res = await fetch('/api/friends/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      alert('Friend request sent!');
      setSearchQuery('');
      setSearchResults([]);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const acceptRequest = async (senderId: number) => {
    try {
      const res = await fetch('/api/friends/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const rejectRequest = async (senderId: number) => {
    try {
      const res = await fetch('/api/friends/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const viewFriendProfile = async (username: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${username}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSelectedFriend(data);
      setFriendView('albums');
      setSelectedFriendAlbum(null);
      setSelectedFriendPuzzle(null);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const friendInventory = useMemo(() => {
    if (!selectedFriend) return {};
    const inv: Record<string, number> = {};
    selectedFriend.progress.forEach(p => {
      inv[p.piece_id] = p.count;
    });
    return inv;
  }, [selectedFriend]);

  const friendDuplicates = useMemo(() => {
    if (!selectedFriend) return [];
    const duplicates: { albumName: string; puzzleName: string; piece: Piece; count: number }[] = [];
    INITIAL_ALBUMS.forEach(album => {
      album.puzzles.forEach(puzzle => {
        puzzle.pieces.forEach(piece => {
          const count = friendInventory[piece.id] || 0;
          if (count > 1) {
            duplicates.push({ albumName: album.name, puzzleName: puzzle.name, piece, count });
          }
        });
      });
    });
    return duplicates;
  }, [selectedFriend, friendInventory]);

  const renderStars = (count: number) => {
    return (
      <div className="flex gap-0.5">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-yellow-400 shadow-[0_0_4px_rgba(250,204,21,0.6)]" />
        ))}
      </div>
    );
  };

  if (!user) return null;

  if (selectedFriend) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => {
              if (friendView === 'puzzle') {
                setFriendView('puzzles');
                setSelectedFriendPuzzle(null);
              } else if (friendView === 'puzzles') {
                setFriendView('albums');
                setSelectedFriendAlbum(null);
              } else if (friendView === 'duplicates') {
                setFriendView('albums');
              } else {
                setSelectedFriend(null);
              }
            }}
            className="text-xs font-bold text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white transition-colors flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            {friendView === 'albums' ? 'Back to Profile' : 'Back'}
          </button>

          {friendView === 'albums' && (
            <button 
              onClick={() => setFriendView('duplicates')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors flex items-center gap-1"
            >
              <ListFilter className="w-4 h-4" />
              View Duplicates
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20">
              <span className="text-2xl font-black text-white uppercase">{selectedFriend.user.username[0]}</span>
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight dark:text-white">{selectedFriend.user.username}</h2>
              <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest">
                {friendView === 'duplicates' ? 'Duplicates' : 
                 friendView === 'puzzle' ? selectedFriendPuzzle?.name :
                 friendView === 'puzzles' ? selectedFriendAlbum?.name :
                 'Friend Collection'}
              </p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {friendView === 'albums' && (
              <motion.div 
                key="friend-albums"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {INITIAL_ALBUMS.map(album => {
                  const totalPieces = album.puzzles.reduce((acc, p) => acc + p.pieces.length, 0);
                  const ownedPieces = album.puzzles.reduce((acc, p) => 
                    acc + p.pieces.filter(pc => (friendInventory[pc.id] || 0) > 0).length, 0
                  );
                  const progress = (ownedPieces / totalPieces) * 100;

                  return (
                    <button
                      key={album.id}
                      onClick={() => {
                        setSelectedFriendAlbum(album);
                        setFriendView('puzzles');
                      }}
                      className="w-full bg-black/[0.02] dark:bg-white/[0.02] rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center justify-between hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-100 dark:hover:border-emerald-900/40 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/40 transition-colors border border-black/5 dark:border-white/5">
                          <LayoutGrid className="w-6 h-6 text-black/20 dark:text-white/20 group-hover:text-emerald-600 dark:group-hover:text-emerald-400" />
                        </div>
                        <div className="text-left">
                          <p className="font-bold text-lg dark:text-white">{album.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-24 h-1.5 bg-black/5 dark:bg-white/10 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-emerald-500 transition-all duration-500" 
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-black text-black/30 dark:text-white/30">{ownedPieces}/{totalPieces}</span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-black/10 dark:text-white/10 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
                    </button>
                  );
                })}
              </motion.div>
            )}

            {friendView === 'puzzles' && selectedFriendAlbum && (
              <motion.div 
                key="friend-puzzles"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {selectedFriendAlbum.puzzles.map(puzzle => {
                  const ownedCount = puzzle.pieces.filter(p => (friendInventory[p.id] || 0) > 0).length;
                  const totalCount = puzzle.pieces.length;
                  const isComplete = ownedCount === totalCount;

                  return (
                    <button
                      key={puzzle.id}
                      onClick={() => {
                        setSelectedFriendPuzzle(puzzle);
                        setFriendView('puzzle');
                      }}
                      className="w-full bg-black/[0.02] dark:bg-white/[0.02] rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center justify-between hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-100 dark:hover:border-emerald-900/40 transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${isComplete ? 'bg-emerald-500 border-emerald-400' : 'bg-white dark:bg-zinc-800 border-black/5 dark:border-white/5'}`}>
                          {isComplete ? <Trophy className="w-6 h-6 text-white" /> : <LayoutGrid className="w-6 h-6 text-black/20 dark:text-white/20" />}
                        </div>
                        <div className="text-left">
                          <p className="font-bold text-lg dark:text-white">{puzzle.name}</p>
                          <p className="text-[10px] font-black text-black/30 dark:text-white/30 uppercase tracking-widest">{ownedCount}/{totalCount} Pieces</p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-black/10 dark:text-white/10 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
                    </button>
                  );
                })}
              </motion.div>
            )}

            {friendView === 'puzzle' && selectedFriendPuzzle && (
              <motion.div 
                key="friend-puzzle-detail"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2"
              >
                {selectedFriendPuzzle.pieces.map(piece => {
                  const count = friendInventory[piece.id] || 0;
                  const userNeedsThis = !currentUserInventory[piece.id] || currentUserInventory[piece.id] === 0;
                  const canTrade = count > 0 && userNeedsThis;

                  return (
                    <div 
                      key={piece.id}
                      className={`p-2 rounded-xl border transition-all ${
                        canTrade 
                          ? 'bg-emerald-500 border-emerald-400 shadow-md shadow-emerald-200 dark:shadow-emerald-900/40' 
                          : count > 0 
                            ? 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/20' 
                            : 'bg-black/[0.02] dark:bg-white/[0.02] border-black/5 dark:border-white/5 opacity-40'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex gap-0.5">
                          {Array.from({ length: piece.stars }).map((_, i) => (
                            <div key={i} className={`w-1 h-1 rounded-full ${canTrade ? 'bg-white' : 'bg-yellow-400'}`} />
                          ))}
                        </div>
                        {count > 1 && (
                          <div className={`${canTrade ? 'bg-white text-emerald-600' : 'bg-emerald-500 text-white'} text-[8px] font-black px-1 py-0.5 rounded`}>
                            +{count - 1}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-center py-2">
                        <LayoutGrid className={`w-6 h-6 ${canTrade ? 'text-white' : count > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-black/10 dark:text-white/10'}`} />
                      </div>
                      <div className="mt-1 text-center">
                        <span className={`text-[8px] font-black ${canTrade ? 'text-white' : count > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-black/20 dark:text-white/20'}`}>
                          {canTrade ? 'YOU NEED' : count > 0 ? 'OWNED' : 'MISSING'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}

            {friendView === 'duplicates' && (
              <motion.div 
                key="friend-duplicates"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {friendDuplicates.length === 0 ? (
                  <p className="text-sm text-black/40 dark:text-white/40 text-center py-8 col-span-full">This friend has no duplicates to share.</p>
                ) : (
                  friendDuplicates.map((d, i) => {
                    const userNeedsThis = !currentUserInventory[d.piece.id] || currentUserInventory[d.piece.id] === 0;
                    
                    return (
                      <div 
                        key={i} 
                        className={`rounded-2xl p-4 border flex items-center justify-between transition-all ${
                          userNeedsThis 
                            ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-200 dark:shadow-emerald-900/40' 
                            : 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className={`text-[10px] font-bold uppercase tracking-wider ${userNeedsThis ? 'text-white/80' : 'text-emerald-600 dark:text-emerald-400'}`}>
                              {d.albumName}
                            </p>
                            {userNeedsThis && (
                              <span className="bg-white text-emerald-600 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest">
                                YOU NEED THIS
                              </span>
                            )}
                          </div>
                          <p className={`font-bold ${userNeedsThis ? 'text-white' : 'dark:text-white'}`}>{d.puzzleName}</p>
                          <div className="mt-1">
                            <div className="flex gap-0.5">
                              {Array.from({ length: d.piece.stars }).map((_, i) => (
                                <div key={i} className={`w-1.5 h-1.5 rounded-full ${userNeedsThis ? 'bg-white' : 'bg-yellow-400'}`} />
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className={`${userNeedsThis ? 'bg-white text-emerald-600' : 'bg-emerald-500 text-white'} text-xs font-black px-2 py-1 rounded-lg`}>
                          +{d.count - 1} EXTRA
                        </div>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* User Info */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center border border-emerald-100 dark:border-emerald-900/20">
              <UserIcon className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight dark:text-white">{user.username}</h2>
              <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">My Profile</p>
            </div>
          </div>
          <div className="flex gap-2">
            {onSettings && (
              <button 
                onClick={onSettings}
                className="p-3 bg-black/5 dark:bg-white/5 text-black/60 dark:text-white/60 rounded-2xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
            )}
            <button 
              onClick={() => logout()}
              className="p-3 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-2xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-black/[0.02] dark:bg-white/[0.02] rounded-2xl p-4 border border-black/5 dark:border-white/5">
            <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest mb-1">Communities</p>
            <p className="text-2xl font-black dark:text-white">{communities.length}</p>
          </div>
          <div className="bg-black/[0.02] dark:bg-white/[0.02] rounded-2xl p-4 border border-black/5 dark:border-white/5">
            <p className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest mb-1">Friends</p>
            <p className="text-2xl font-black dark:text-white">{friends.length}</p>
          </div>
        </div>
      </div>

      {/* Add Friend Section */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 dark:text-white/40 px-1">Add Friends</h3>
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-4 shadow-sm space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/30" />
            <input 
              type="text"
              placeholder="Search by username..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 rounded-2xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all dark:text-white"
            />
          </div>
          
          {error && <p className="text-xs font-bold text-red-500 px-1">{error}</p>}

          <AnimatePresence>
            {searchResults.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2"
              >
                {searchResults.map(u => (
                  <div key={u.id} className="flex items-center justify-between p-3 bg-black/[0.02] dark:bg-white/[0.02] rounded-xl border border-black/5 dark:border-white/5">
                    <span className="font-bold dark:text-white">{u.username}</span>
                    <button 
                      onClick={() => sendRequest(u.id)}
                      className="flex items-center gap-2 bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors"
                    >
                      <UserPlus className="w-3 h-3" />
                      ADD
                    </button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Pending Requests Section */}
      {pendingRequests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 dark:text-white/40 px-1 flex items-center gap-2">
            <Clock className="w-3 h-3" />
            Pending Requests
          </h3>
          <div className="space-y-2">
            {pendingRequests.map(req => (
              <div key={req.sender_id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-100 dark:border-emerald-900/20 p-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center">
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 uppercase">{req.sender_username[0]}</span>
                  </div>
                  <span className="font-bold dark:text-white">{req.sender_username}</span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => acceptRequest(req.sender_id)}
                    className="p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => rejectRequest(req.sender_id)}
                    className="p-2 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Friends Section */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 dark:text-white/40 px-1">My Friends</h3>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : friends.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-8 text-center">
            <p className="text-sm text-black/40 dark:text-white/40">You haven't added any friends yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {friends.map(friend => (
              <div 
                key={friend.id}
                className="w-full bg-white dark:bg-zinc-900 rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center justify-between hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-100 dark:hover:border-emerald-900/40 transition-all group shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => viewFriendProfile(friend.username)}
                    className="w-10 h-10 bg-black/5 dark:bg-white/5 rounded-xl flex items-center justify-center group-hover:bg-white dark:group-hover:bg-zinc-800 transition-all shadow-sm hover:scale-110 active:scale-95"
                    title={`View ${friend.username}'s puzzles`}
                  >
                    <span className="text-lg font-black text-black/20 dark:text-white/20 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 uppercase">{friend.username[0]}</span>
                  </button>
                  <button 
                    onClick={() => viewFriendProfile(friend.username)}
                    className="font-bold dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    {friend.username}
                  </button>
                </div>
                <button 
                  onClick={() => viewFriendProfile(friend.username)}
                  className="p-2"
                >
                  <ChevronRight className="w-5 h-5 text-black/10 dark:text-white/10 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Communities Section */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 dark:text-white/40 px-1">My Communities</h3>
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : communities.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-8 text-center">
            <p className="text-sm text-black/40 dark:text-white/40">You haven't joined any communities yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {communities.map(comm => (
              <div key={comm.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center">
                    <Hash className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold dark:text-white truncate">{comm.name}</p>
                    <p className="text-[10px] font-black text-black/20 dark:text-white/20 uppercase tracking-widest">Code: {comm.invite_code}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
