'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Room {
  id: string;
  name: string;
  description: string;
  theme: string;
  current_mode: string;
  member_count: number;
  is_private: boolean;
  creator_id: string;
  room_members: Array<{ user_id: string }>;
}

interface Profile {
  id: string;
  username: string;
  full_name: string;
  mood_emoji?: string;
  mood_color?: string;
  mood_status?: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [userRooms, setUserRooms] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchUserData();
      subscribeToRooms();
    }
  }, [user]);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setUser(user);
    } catch (error) {
      console.error('Error checking user:', error);
      router.push('/login');
    }
  };

  const fetchUserData = async () => {
    try {
      // Fetch user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profile) setProfile(profile);

      // Fetch rooms
      const { data: rooms } = await supabase
        .from('rooms')
        .select('*, room_members(user_id)');

      if (rooms) {
        setRooms(rooms);
        const userRoomIds = rooms
          .filter(room => room.room_members.some((member: { user_id: string }) => member.user_id === user.id))
          .map(room => room.id);
        setUserRooms(userRoomIds);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToRooms = () => {
    const channel = supabase
      .channel('rooms')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rooms'
        },
        fetchUserData
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleCreateRoom = async (data: {
    name: string;
    description: string;
    theme: string;
    is_private: boolean;
  }) => {
    setActionLoading(true);
    try {
      const { data: room, error } = await supabase
        .from('rooms')
        .insert({
          ...data,
          creator_id: user.id,
          current_mode: 'collaborative'
        })
        .select()
        .single();

      if (error) throw error;

      // Add creator as a member
      await supabase
        .from('room_members')
        .insert({
          room_id: room.id,
          user_id: user.id,
          role: 'admin'
        });

      setIsCreateModalOpen(false);
      await fetchUserData();
    } catch (error) {
      console.error('Error creating room:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    setActionLoading(true);
    try {
      await supabase
        .from('room_members')
        .insert({
          room_id: roomId,
          user_id: user.id,
          role: 'member'
        });

      await fetchUserData();
    } catch (error) {
      console.error('Error joining room:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveRoom = async (roomId: string) => {
    setActionLoading(true);
    try {
      await supabase
        .from('room_members')
        .delete()
        .match({
          room_id: roomId,
          user_id: user.id
        });

      await fetchUserData();
    } catch (error) {
      console.error('Error leaving room:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="glass sticky top-0 z-50">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold bg-gradient-to-r from-green-500 to-orange-500 bg-clip-text text-transparent">
            Gen-X
          </div>
          <div className="flex gap-6 items-center">
            <Link href="/dashboard" className="text-green-500 font-semibold">
              Dashboard
            </Link>
            <Link href="/rooms" className="hover:text-green-500 transition">
              Rooms
            </Link>
            <Link href="/canvas" className="hover:text-green-500 transition">
              Canvas
            </Link>
            <Link href="/profile" className="hover:text-green-500 transition">
              Profile
            </Link>
            <button onClick={handleSignOut} className="text-sm hover:text-orange-500 transition">
              Logout
            </button>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-green-500 to-orange-500 bg-clip-text text-transparent">
            Welcome, {profile?.username}! 👋
          </h1>
          <p className="text-xl text-gray-400">
            What will you create today?
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="col-span-full">
            <div className="glass p-6">
              <h2 className="text-2xl font-bold mb-6">🎨 Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Link 
                  href="/rooms"
                  className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition flex items-center gap-3"
                >
                  <span className="text-2xl">🏠</span>
                  <div>
                    <p className="font-semibold">Join a Room</p>
                    <p className="text-xs text-gray-400">Find your community</p>
                  </div>
                </Link>
                <Link 
                  href="/canvas"
                  className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition flex items-center gap-3"
                >
                  <span className="text-2xl">🎨</span>
                  <div>
                    <p className="font-semibold">Create Canvas</p>
                    <p className="text-xs text-gray-400">Start collaborating</p>
                  </div>
                </Link>
                <Link 
                  href="/time-capsules"
                  className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition flex items-center gap-3"
                >
                  <span className="text-2xl">⏰</span>
                  <div>
                    <p className="font-semibold">Time Capsule</p>
                    <p className="text-xs text-gray-400">Future memories</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="glass p-6">
              <h2 className="text-2xl font-bold mb-6">🚪 Your Recent Rooms</h2>
              <div className="grid gap-4">
                {rooms.slice(0, 4).map(room => (
                  <Link 
                    key={room.id}
                    href={`/rooms/${room.id}`}
                    className="p-4 bg-white/5 rounded-2xl hover:bg-white/10 transition"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">{room.name}</h3>
                      <span className="text-xs bg-green-500/20 text-green-500 px-2 py-1 rounded">
                        {room.theme}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400">{room.description}</p>
                    <p className="text-xs text-gray-500 mt-2">{room.member_count} members</p>
                  </Link>
                ))}
                {rooms.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    <p className="mb-4">No rooms joined yet.</p>
                    <Link href="/rooms" className="text-green-500 hover:underline">
                      Explore Rooms →
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass p-6">
              <h2 className="text-2xl font-bold mb-6">💫 Your Status</h2>
              {profile && (
                <div className="text-center">
                  <div 
                    className="w-20 h-20 mx-auto rounded-full flex items-center justify-center text-4xl shadow-lg mb-4"
                    style={{ backgroundColor: profile.mood_color || '#10B981' }}
                  >
                    {profile.mood_emoji || '😊'}
                  </div>
                  <p className="font-semibold mb-1">{profile.username}</p>
                  <p className="text-sm text-gray-400">{profile.mood_status || 'Set your status'}</p>
                  <Link 
                    href="/profile"
                    className="mt-4 inline-block text-green-500 hover:underline text-sm"
                  >
                    Update Status →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}