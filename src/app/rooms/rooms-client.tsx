'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Room {
  id: string;
  name: string;
  description: string;
  theme: string;
  current_mode: string;
  mode_changes_at: string;
  member_count: number;
  is_private: boolean;
}

const roomModes = [
  { mode: 'discussion', color: 'green', emoji: '💬', description: 'Open conversations and sharing' },
  { mode: 'challenge', color: 'orange', emoji: '🏆', description: 'Creative challenges and contests' },
  { mode: 'showcase', color: 'purple', emoji: '✨', description: 'Share your best work' },
  { mode: 'collab', color: 'blue', emoji: '🤝', description: 'Group projects and partnerships' },
  { mode: 'chill', color: 'gray', emoji: '😌', description: 'Casual hangout and vibes' }
];

const themes = [
  { id: 'photography', name: 'Photography', emoji: '📸' },
  { id: 'music', name: 'Music', emoji: '🎵' },
  { id: 'art', name: 'Art & Design', emoji: '🎨' },
  { id: 'tech', name: 'Technology', emoji: '💻' },
  { id: 'gaming', name: 'Gaming', emoji: '🎮' },
  { id: 'books', name: 'Books & Literature', emoji: '📚' },
  { id: 'cooking', name: 'Cooking', emoji: '👨‍🍳' },
  { id: 'fitness', name: 'Fitness', emoji: '💪' }
];

interface RoomsClientProps {
  initialRooms: Room[];
  initialUserRooms: string[];
  userId: string | undefined;
}

export default function RoomsClient({ initialRooms, initialUserRooms, userId }: RoomsClientProps) {
  const [rooms] = useState<Room[]>(initialRooms);
  const [userRooms] = useState<string[]>(initialUserRooms);
  const [loading] = useState(false); // Data is pre-loaded by the server
  const [selectedFilter, setSelectedFilter] = useState('all');

  // Create Room Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [newRoom, setNewRoom] = useState({
    name: '',
    description: '',
    theme: 'photography',
    is_private: false
  });

  const router = useRouter();
  const supabase = createClient();

  // Create Room Function
  const createRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      router.push('/login');
      return;
    }

    if (!newRoom.name.trim()) {
      alert('Please enter a room name');
      return;
    }

    setCreateLoading(true);

    try {
      const modeChangesAt = new Date();
      modeChangesAt.setDate(modeChangesAt.getDate() + 7);

      const { data, error } = await supabase
        .from('rooms')
        .insert({
          name: newRoom.name,
          description: newRoom.description,
          theme: newRoom.theme,
          current_mode: 'discussion',
          mode_changes_at: modeChangesAt.toISOString(),
          creator_id: userId,
          member_count: 1,
          is_private: newRoom.is_private
        })
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('room_members')
        .insert({ room_id: data.id, user_id: userId, role: 'creator' });

      setNewRoom({ name: '', description: '', theme: 'photography', is_private: false });
      setShowCreateModal(false);
      
      alert('Room created successfully!');
      router.refresh(); // Re-fetches server data and re-renders the page
    } catch (error: any) {
      console.error('Error creating room:', error);
      alert('Failed to create room: ' + (error.message || 'An unknown error occurred.'));
    } finally {
      setCreateLoading(false);
    }
  };

  const joinRoom = async (roomId: string) => {
    if (!userId) {
      router.push('/login');
      return;
    }

    const { error } = await supabase
      .from('room_members')
      .insert({ room_id: roomId, user_id: userId, role: 'member' });

    if (!error) {
      await supabase.rpc('increment_room_members', { room_id: roomId });
      router.refresh();
    }
  };

  const leaveRoom = async (roomId: string) => {
    if (!userId) return;

    const { error } = await supabase
      .from('room_members')
      .delete()
      .match({ room_id: roomId, user_id: userId });

    if (!error) {
      await supabase.rpc('decrement_room_members', { room_id: roomId });
      router.refresh();
    }
  };

  const getModeInfo = (mode: string) => roomModes.find(m => m.mode === mode) || roomModes[0];

  const getTimeUntilModeChange = (modeChangesAt: string) => {
    const diff = new Date(modeChangesAt).getTime() - new Date().getTime();
    if (diff <= 0) return 'Changing soon';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const filteredRooms = rooms.filter(room => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'joined') return userRooms.includes(room.id);
    if (selectedFilter === 'available') return !userRooms.includes(room.id);
    return room.theme.toLowerCase().includes(selectedFilter);
  });

  return (
    <>
      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-8">
        {['all', 'joined', 'available', 'photography', 'music', 'art', 'tech', 'gaming'].map((filter) => (
          <button key={filter} onClick={() => setSelectedFilter(filter)} className={`px-4 py-2 rounded-xl transition ${selectedFilter === filter ? 'bg-green-500 text-black font-semibold' : 'bg-white/5 hover:bg-white/10'}`}>
            {filter === 'all' ? 'All Rooms' : filter === 'joined' ? 'Your Rooms' : filter === 'available' ? 'Available' : filter.charAt(0).toUpperCase() + filter.slice(1)}
          </button>
        ))}
      </div>

      {/* Rooms Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRooms.map((room) => {
          const modeInfo = getModeInfo(room.current_mode);
          const isJoined = userRooms.includes(room.id);
          return (
            <div key={room.id} className={`card hover:scale-105 transition-transform ${isJoined ? 'ring-2 ring-green-500/50' : ''}`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold flex items-center gap-2">{themes.find(t => t.id === room.theme)?.emoji || '🌟'} {room.name}</h3>
                {isJoined && <span className="text-xs bg-green-500/20 text-green-500 px-2 py-1 rounded">Joined</span>}
              </div>
              <div className="flex items-center gap-3 mb-4 p-3 bg-white/5 rounded-xl">
                <span className="text-2xl">{modeInfo.emoji}</span>
                <div>
                  <p className="font-semibold capitalize">{room.current_mode} Mode</p>
                  <p className="text-xs text-gray-400">Changes in {getTimeUntilModeChange(room.mode_changes_at)}</p>
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-4 line-clamp-2">{room.description}</p>
              <div className="flex items-center justify-between mb-6">
                <span className="text-sm text-gray-500 flex items-center gap-1">👥 {room.member_count} members</span>
                <span className="text-sm text-gray-500 capitalize">{themes.find(t => t.id === room.theme)?.name || room.theme}</span>
              </div>
              <div className="flex gap-2">
                {isJoined ? (
                  <>
                    <Link href={`/rooms/${room.id}`} className="btn-primary flex-1 text-center py-2">Enter Room</Link>
                    <button onClick={() => leaveRoom(room.id)} className="px-4 py-2 bg-red-500/20 text-red-500 rounded-xl hover:bg-red-500/30 transition text-sm">Leave</button>
                  </>
                ) : (
                  <button onClick={() => joinRoom(room.id)} className="btn-primary w-full">Join Room</button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredRooms.length === 0 && !loading && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🏠</div>
          <h2 className="text-2xl font-bold mb-2">No rooms found</h2>
          <p className="text-gray-400">Try adjusting your filters or create a new room!</p>
        </div>
      )}

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-black border border-white/20 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-6">Create New Room</h2>
            <form onSubmit={createRoom} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Room Name</label>
                <input type="text" value={newRoom.name} onChange={(e) => setNewRoom({ ...newRoom, name: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-green-500 text-white" placeholder="e.g., Daily Photography Challenge" required />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Theme</label>
                <select value={newRoom.theme} onChange={(e) => setNewRoom({ ...newRoom, theme: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-green-500 text-white">
                  {themes.map((theme) => (<option key={theme.id} value={theme.id} className="bg-black">{theme.emoji} {theme.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea value={newRoom.description} onChange={(e) => setNewRoom({ ...newRoom, description: e.target.value })} className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-green-500 text-white h-24 resize-none" placeholder="Describe what this room is about..." />
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="private" checked={newRoom.is_private} onChange={(e) => setNewRoom({ ...newRoom, is_private: e.target.checked })} className="w-4 h-4 rounded" />
                <label htmlFor="private" className="text-sm">Make this room private</label>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setShowCreateModal(false)} className="flex-1 px-4 py-3 bg-white/5 rounded-xl hover:bg-white/10 transition" disabled={createLoading}>Cancel</button>
                <button type="submit" className="flex-1 btn-primary disabled:opacity-50" disabled={createLoading}>{createLoading ? 'Creating...' : 'Create Room'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}