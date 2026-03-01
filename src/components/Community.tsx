import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Search, ChevronRight, LayoutGrid, Plus, UserPlus, Hash, Copy, Check, LogOut, MessageSquare, Info, Trophy } from 'lucide-react';
import { INITIAL_ALBUMS } from '../data/initialData';
import { useAuth } from '../contexts/AuthContext';
import { Album, Puzzle, Piece } from '../types';

interface User {
  id: number;
  username: string;
  role?: string;
}

interface Community {
  id: number;
  name: string;
  invite_code: string;
  creator_id: number;
}

interface CommunityDuplicate {
  username: string;
  album_id: string;
  puzzle_id: string;
  piece_id: string;
  count: number;
}

interface UserProfile {
  user: User;
  progress: { album_id: string; puzzle_id: string; piece_id: string; count: number }[];
}

interface CommunityProps {
  currentUserInventory?: Record<string, number>;
}

export function Community({ currentUserInventory = {} }: CommunityProps) {
  const { user: currentUser } = useAuth();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState<Community | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [communityDuplicates, setCommunityDuplicates] = useState<CommunityDuplicate[]>([]);
  const [selectedMember, setSelectedMember] = useState<UserProfile | null>(null);
  const [selectedMemberAlbum, setSelectedMemberAlbum] = useState<Album | null>(null);
  const [selectedMemberPuzzle, setSelectedMemberPuzzle] = useState<Puzzle | null>(null);
  const [memberView, setMemberView] = useState<'albums' | 'puzzles' | 'puzzle' | 'duplicates'>('albums');
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [newCommunityName, setNewCommunityName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [inviteUsername, setInviteUsername] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'members' | 'duplicates'>('members');

  useEffect(() => {
    if (currentUser) {
      fetchCommunities();
    }
  }, [currentUser]);

  const fetchCommunities = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/communities');
      const data = await res.json();
      setCommunities(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCommunityDetails = async (communityId: number) => {
    setLoading(true);
    try {
      const [membersRes, duplicatesRes] = await Promise.all([
        fetch(`/api/communities/${communityId}/members`),
        fetch(`/api/communities/${communityId}/duplicates`)
      ]);
      const membersData = await membersRes.json();
      const duplicatesData = await duplicatesRes.json();
      setMembers(membersData);
      setCommunityDuplicates(duplicatesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCommunityName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setNewCommunityName('');
      setShowCreate(false);
      fetchCommunities();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const joinCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch('/api/communities/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setInviteCode('');
      setShowJoin(false);
      fetchCommunities();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const inviteByUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCommunity) return;
    setError('');
    try {
      const res = await fetch(`/api/communities/${selectedCommunity.id}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: inviteUsername }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      setInviteUsername('');
      setShowInvite(false);
      fetchCommunityDetails(selectedCommunity.id);
      alert(`Invited ${inviteUsername} successfully!`);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const leaveCommunity = async (communityId: number) => {
    if (!confirm('Are you sure you want to leave this community?')) return;
    try {
      const res = await fetch(`/api/communities/${communityId}/leave`, {
        method: 'POST',
      });
      if (res.ok) {
        setSelectedCommunity(null);
        fetchCommunities();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const viewProfile = async (username: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/${username}`);
      const data = await res.json();
      
      // Find role from members list
      const memberInfo = members.find(m => m.username === username);
      if (memberInfo) {
        data.user.role = memberInfo.role;
      }
      
      setSelectedMember(data);
      setMemberView('albums');
      setSelectedMemberAlbum(null);
      setSelectedMemberPuzzle(null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const promoteMember = async (userId: number, role: string) => {
    if (!selectedCommunity) return;
    try {
      const res = await fetch(`/api/communities/${selectedCommunity.id}/promote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      });
      if (res.ok) {
        fetchCommunityDetails(selectedCommunity.id);
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const kickMember = async (userId: number, username: string) => {
    if (!selectedCommunity) return;
    if (!confirm(`Are you sure you want to kick ${username} from the community?`)) return;
    
    try {
      const res = await fetch(`/api/communities/${selectedCommunity.id}/kick`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        fetchCommunityDetails(selectedCommunity.id);
      } else {
        const data = await res.json();
        alert(data.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!currentUser) {
    return (
      <div className="text-center py-12 space-y-4">
        <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
          <Users className="w-8 h-8 text-black/20 dark:text-white/20" />
        </div>
        <div>
          <p className="font-bold text-black/60 dark:text-white/60">Log in to join communities</p>
          <p className="text-xs text-black/40 dark:text-white/40 mt-1">Communities allow you to share puzzles with friends.</p>
        </div>
      </div>
    );
  }

  if (selectedMember) {
    const inventory: Record<string, number> = {};
    selectedMember.progress.forEach(p => {
      inventory[p.piece_id] = p.count;
    });

    const duplicates: any[] = [];
    INITIAL_ALBUMS.forEach(album => {
      album.puzzles.forEach(puzzle => {
        puzzle.pieces.forEach(piece => {
          const count = inventory[piece.id] || 0;
          if (count > 1) {
            duplicates.push({ albumName: album.name, puzzleName: puzzle.name, piece, count });
          }
        });
      });
    });

    const isCreator = selectedCommunity.creator_id === selectedMember.user.id;
    const isAdmin = selectedMember.user.role === 'admin';
    const currentUserIsAdmin = members.find(m => m.id === currentUser.id)?.role === 'admin' || selectedCommunity.creator_id === currentUser.id;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => {
              if (memberView === 'puzzle') {
                setMemberView('puzzles');
                setSelectedMemberPuzzle(null);
              } else if (memberView === 'puzzles') {
                setMemberView('albums');
                setSelectedMemberAlbum(null);
              } else if (memberView === 'duplicates') {
                setMemberView('albums');
              } else {
                setSelectedMember(null);
              }
            }}
            className="text-xs font-bold text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white transition-colors flex items-center gap-1"
          >
            <ChevronRight className="w-4 h-4 rotate-180" />
            {memberView === 'albums' ? 'Back to Members' : 'Back'}
          </button>

          {memberView === 'albums' && (
            <button 
              onClick={() => setMemberView('duplicates')}
              className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors flex items-center gap-1"
            >
              <LayoutGrid className="w-4 h-4" />
              View Duplicates
            </button>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20">
                <span className="text-2xl font-black text-white uppercase">{selectedMember.user.username[0]}</span>
              </div>
              <div>
                <h2 className="text-2xl font-black tracking-tight dark:text-white">{selectedMember.user.username}</h2>
                <div className="flex gap-2 mt-1">
                  <span className="text-[10px] text-black/40 dark:text-white/40 font-bold uppercase tracking-widest">
                    {memberView === 'duplicates' ? 'Duplicates' : 
                     memberView === 'puzzle' ? selectedMemberPuzzle?.name :
                     memberView === 'puzzles' ? selectedMemberAlbum?.name :
                     'Member Collection'}
                  </span>
                  {isCreator && <span className="text-[8px] font-black bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-1.5 py-0.5 rounded uppercase tracking-widest">Creator</span>}
                  {isAdmin && !isCreator && <span className="text-[8px] font-black bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded uppercase tracking-widest">Admin</span>}
                </div>
              </div>
            </div>

            {currentUserIsAdmin && !isCreator && selectedMember.user.id !== currentUser.id && memberView === 'albums' && (
              <div className="flex flex-col gap-2">
                <button
                  onClick={async () => {
                    await promoteMember(selectedMember.user.id, isAdmin ? 'member' : 'admin');
                    setSelectedMember(null);
                  }}
                  className={`text-[10px] font-black px-4 py-2 rounded-xl transition-colors ${isAdmin ? 'bg-black/5 dark:bg-white/5 text-black/40 dark:text-white/40 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400' : 'bg-emerald-600 text-white hover:bg-emerald-700'}`}
                >
                  {isAdmin ? 'DEMOTE' : 'MAKE ADMIN'}
                </button>
                {(selectedCommunity.creator_id === currentUser.id || !isAdmin) && (
                  <button
                    onClick={async () => {
                      await kickMember(selectedMember.user.id, selectedMember.user.username);
                      setSelectedMember(null);
                    }}
                    className="text-[10px] font-black px-4 py-2 rounded-xl bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
                  >
                    KICK MEMBER
                  </button>
                )}
              </div>
            )}
          </div>

          <AnimatePresence mode="wait">
            {memberView === 'albums' && (
              <motion.div 
                key="member-albums"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-1 gap-3"
              >
                {INITIAL_ALBUMS.map(album => {
                  const totalPieces = album.puzzles.reduce((acc, p) => acc + p.pieces.length, 0);
                  const ownedPieces = album.puzzles.reduce((acc, p) => 
                    acc + p.pieces.filter(pc => (inventory[pc.id] || 0) > 0).length, 0
                  );
                  const progress = (ownedPieces / totalPieces) * 100;

                  return (
                    <button
                      key={album.id}
                      onClick={() => {
                        setSelectedMemberAlbum(album);
                        setMemberView('puzzles');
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

            {memberView === 'puzzles' && selectedMemberAlbum && (
              <motion.div 
                key="member-puzzles"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-1 gap-3"
              >
                {selectedMemberAlbum.puzzles.map(puzzle => {
                  const ownedCount = puzzle.pieces.filter(p => (inventory[p.id] || 0) > 0).length;
                  const totalCount = puzzle.pieces.length;
                  const isComplete = ownedCount === totalCount;

                  return (
                    <button
                      key={puzzle.id}
                      onClick={() => {
                        setSelectedMemberPuzzle(puzzle);
                        setMemberView('puzzle');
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

            {memberView === 'puzzle' && selectedMemberPuzzle && (
              <motion.div 
                key="member-puzzle-detail"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="grid grid-cols-3 gap-2"
              >
                {selectedMemberPuzzle.pieces.map(piece => {
                  const count = inventory[piece.id] || 0;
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

            {memberView === 'duplicates' && (
              <motion.div 
                key="member-duplicates"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-3"
              >
                {duplicates.length === 0 ? (
                  <p className="text-sm text-black/40 dark:text-white/40 text-center py-8">This user has no duplicates to share.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {duplicates.map((d, i) => {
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
                          </div>
                          <div className={`${userNeedsThis ? 'bg-white text-emerald-600' : 'bg-emerald-500 text-white'} text-xs font-black px-2 py-1 rounded-lg`}>
                            +{d.count - 1}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  if (selectedCommunity) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => setSelectedCommunity(null)}
            className="text-xs font-bold text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white transition-colors"
          >
            ← Back to Communities
          </button>
          <div className="flex gap-2">
            <div 
              onClick={() => copyInviteCode(selectedCommunity.invite_code)}
              className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 px-3 py-1.5 rounded-xl cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
            >
              <Hash className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-black tabular-nums dark:text-white">{selectedCommunity.invite_code}</span>
              {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3 text-black/20 dark:text-white/20" />}
            </div>
            <button 
              onClick={() => leaveCommunity(selectedCommunity.id)}
              className="p-1.5 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
              title="Leave Community"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-black tracking-tight dark:text-white">{selectedCommunity.name}</h2>
              <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">Community Dashboard</p>
            </div>
            <button 
              onClick={() => setShowInvite(!showInvite)}
              className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-4 py-2 rounded-xl text-xs font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              INVITE
            </button>
          </div>

          <AnimatePresence>
            {showInvite && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-6"
              >
                <form onSubmit={inviteByUsername} className="bg-black/[0.02] dark:bg-white/[0.02] p-4 rounded-2xl border border-black/5 dark:border-white/5 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-black/40 dark:text-white/40 px-1">Invite by Username or ID</label>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        value={inviteUsername}
                        onChange={(e) => setInviteUsername(e.target.value)}
                        placeholder="Enter username or 9-digit ID"
                        className="flex-1 bg-white dark:bg-zinc-800 border border-black/5 dark:border-white/5 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-white"
                        required
                      />
                      <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold">SEND</button>
                    </div>
                  </div>
                  {error && <p className="text-[10px] font-bold text-red-500 px-1">{error}</p>}
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex border-b border-black/5 dark:border-white/5 mb-6">
            <button 
              onClick={() => setActiveTab('members')}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-widest transition-colors border-b-2 ${activeTab === 'members' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-black/40 dark:text-white/40'}`}
            >
              Members ({members.length})
            </button>
            <button 
              onClick={() => setActiveTab('duplicates')}
              className={`flex-1 py-3 text-xs font-bold uppercase tracking-widest transition-colors border-b-2 ${activeTab === 'duplicates' ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400' : 'border-transparent text-black/40 dark:text-white/40'}`}
            >
              Duplicates ({communityDuplicates.length})
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {loading ? (
              <div className="flex justify-center py-12 col-span-full">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : activeTab === 'members' ? (
              members.length === 0 ? (
                <p className="text-center text-black/40 dark:text-white/40 py-12 col-span-full">No members found.</p>
              ) : (
                members.map(member => {
                  const isCreator = selectedCommunity.creator_id === member.id;
                  const isAdmin = member.role === 'admin';

                  return (
                    <div
                      key={member.id}
                      className="w-full bg-black/[0.02] dark:bg-white/[0.02] rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center justify-between hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-100 dark:hover:border-emerald-900/40 transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => viewProfile(member.username)}
                          className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/40 transition-colors shadow-sm hover:scale-110 active:scale-95 transition-transform"
                          title={`View ${member.username}'s puzzles`}
                        >
                          <span className="text-lg font-black text-black/20 dark:text-white/20 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 uppercase">{member.username[0]}</span>
                        </button>
                        <div className="text-left">
                          <button 
                            onClick={() => viewProfile(member.username)}
                            className="font-bold text-lg dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                          >
                            {member.username} {member.id === currentUser.id && '(You)'}
                          </button>
                          <div className="flex gap-2 mt-0.5">
                            {isCreator && <span className="text-[8px] font-black bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-1.5 py-0.5 rounded uppercase tracking-widest">Creator</span>}
                            {isAdmin && !isCreator && <span className="text-[8px] font-black bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded uppercase tracking-widest">Admin</span>}
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => viewProfile(member.username)}
                        className="p-2"
                      >
                        <ChevronRight className="w-5 h-5 text-black/20 dark:text-white/20 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
                      </button>
                    </div>
                  );
                })
              )
            ) : (
              communityDuplicates.length === 0 ? (
                <div className="text-center py-12 space-y-3 col-span-full">
                  <div className="w-12 h-12 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
                    <LayoutGrid className="w-6 h-6 text-black/20 dark:text-white/20" />
                  </div>
                  <p className="text-sm text-black/40 dark:text-white/40">No duplicates available in this community yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 col-span-full">
                  {communityDuplicates.map((dup, i) => {
                    const album = INITIAL_ALBUMS.find(a => a.id === dup.album_id);
                    const puzzle = album?.puzzles.find(p => p.id === dup.puzzle_id);
                    const piece = puzzle?.pieces.find(p => p.id === dup.piece_id);
                    const userNeedsThis = !currentUserInventory[dup.piece_id] || currentUserInventory[dup.piece_id] === 0;
                    
                    return (
                      <div 
                        key={i} 
                        className={`rounded-2xl p-4 border flex items-center justify-between transition-all ${
                          userNeedsThis 
                            ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-200 dark:shadow-emerald-900/40' 
                            : 'bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/20'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                            userNeedsThis ? 'bg-white/20 border-white/30' : 'bg-white dark:bg-zinc-800 border-emerald-100 dark:border-emerald-900/20'
                          }`}>
                            <LayoutGrid className={`w-5 h-5 ${userNeedsThis ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className={`text-[10px] font-bold uppercase tracking-wider ${userNeedsThis ? 'text-white/80' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {puzzle?.name || 'Unknown Puzzle'}
                              </p>
                              {userNeedsThis && (
                                <span className="bg-white text-emerald-600 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest">
                                  YOU NEED THIS
                                </span>
                              )}
                            </div>
                            <p className={`font-bold text-sm ${userNeedsThis ? 'text-white' : 'dark:text-white'}`}>
                              Owned by <span className={userNeedsThis ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'}>{dup.username}</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <div className={`${userNeedsThis ? 'bg-white text-emerald-600' : 'bg-emerald-500 text-white'} text-[10px] font-black px-2 py-1 rounded-lg`}>
                            +{dup.count - 1} EXTRA
                          </div>
                          <div className="flex gap-0.5">
                            {Array.from({ length: piece?.stars || 0 }).map((_, i) => (
                              <div key={i} className={`w-1.5 h-1.5 rounded-full ${userNeedsThis ? 'bg-white' : 'bg-yellow-400'}`} />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-2xl font-black tracking-tight dark:text-white">Communities</h2>
          <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">Private groups for friends</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => { setShowJoin(true); setShowCreate(false); setError(''); }}
            className="p-2 bg-white dark:bg-zinc-900 border border-black/5 dark:border-white/5 rounded-xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors"
            title="Join Community"
          >
            <UserPlus className="w-5 h-5" />
          </button>
          <button 
            onClick={() => { setShowCreate(true); setShowJoin(false); setError(''); }}
            className="p-2 bg-emerald-600 rounded-xl text-white shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20 hover:bg-emerald-700 transition-colors"
            title="Create Community"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {(showCreate || showJoin) && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center">
                  {showCreate ? <Plus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> : <UserPlus className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                </div>
                <h3 className="font-black text-lg dark:text-white">{showCreate ? 'Create Community' : 'Join Community'}</h3>
              </div>
              <form onSubmit={showCreate ? createCommunity : joinCommunity} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-black/40 dark:text-white/40 px-1">
                    {showCreate ? 'Community Name' : 'Invite Code'}
                  </label>
                  <input 
                    type="text"
                    value={showCreate ? newCommunityName : inviteCode}
                    onChange={(e) => showCreate ? setNewCommunityName(e.target.value) : setInviteCode(e.target.value)}
                    placeholder={showCreate ? "e.g. The Puzzle Squad" : "Enter 6-digit code"}
                    className="w-full bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 rounded-2xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all dark:text-white"
                    required
                  />
                </div>
                {error && <p className="text-xs font-bold text-red-500 px-1">{error}</p>}
                <div className="flex gap-3">
                  <button 
                    type="button"
                    onClick={() => { setShowCreate(false); setShowJoin(false); setError(''); }}
                    className="flex-1 bg-black/5 dark:bg-white/5 text-black/60 dark:text-white/60 font-bold py-3 rounded-2xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                  >
                    CANCEL
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-2xl shadow-lg shadow-emerald-200 dark:shadow-emerald-900/20 hover:bg-emerald-700 transition-colors"
                  >
                    {showCreate ? 'CREATE' : 'JOIN'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="flex justify-center py-12 col-span-full">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : communities.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-12 text-center space-y-4 shadow-sm col-span-full">
            <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
              <Users className="w-8 h-8 text-black/20 dark:text-white/20" />
            </div>
            <div>
              <p className="font-bold text-black/60 dark:text-white/60">No communities yet</p>
              <p className="text-xs text-black/40 dark:text-white/40 mt-1">Create one or join your friends' group.</p>
            </div>
          </div>
        ) : (
          communities.map(community => (
            <button
              key={community.id}
              onClick={() => {
                setSelectedCommunity(community);
                fetchCommunityDetails(community.id);
              }}
              className="w-full bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-5 flex items-center justify-between hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-all group shadow-sm active:scale-[0.98] text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/40 transition-colors border border-emerald-100 dark:border-emerald-900/20 shrink-0">
                  <Users className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-lg block group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors dark:text-white truncate">{community.name}</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-black text-black/30 dark:text-white/30 uppercase tracking-widest bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md">Code: {community.invite_code}</span>
                  </div>
                </div>
              </div>
              <ChevronRight className="w-6 h-6 text-black/10 dark:text-white/10 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all shrink-0" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}

