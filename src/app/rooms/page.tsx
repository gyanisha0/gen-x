import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import RoomsClient from './rooms-client';
import { cookies } from 'next/headers';

// This file is now a Server Component, so we fetch data directly.
// All client-side interactivity will be in `RoomsClient`.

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

export default async function RoomsPage() {
  const cookieStore = cookies();
  const supabase = createClient(); // The server client gets cookies automatically

  const { data: { user } } = await supabase.auth.getUser();

  const roomsPromise = supabase
    .from('rooms')
    .select('*')
    .eq('is_private', false)
    .order('member_count', { ascending: false });

  const userRoomsPromise = user ? supabase
    .from('room_members')
    .select('room_id')
    .eq('user_id', user.id) : Promise.resolve({ data: [] });

  const [{ data: roomsData }, { data: userRoomsData }] = await Promise.all([
    roomsPromise,
    userRoomsPromise
  ]);

  const rooms = roomsData || [];
  const userRooms = userRoomsData?.map((item: { room_id: string }) => item.room_id) || [];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass sticky top-0 z-50">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <Link href="/dashboard">
            <div className="text-2xl font-bold bg-gradient-to-r from-green-500 to-orange-500 bg-clip-text text-transparent cursor-pointer">
              Gen-X
            </div>
          </Link>
          <div className="flex gap-6 items-center">
            <Link href="/dashboard" className="hover:text-green-500 transition">Dashboard</Link>
            <Link href="/rooms" className="text-green-500 font-semibold">Rooms</Link>
            <Link href="/canvas" className="hover:text-green-500 transition">Canvas</Link>
            <Link href="/profile" className="hover:text-green-500 transition">Profile</Link>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-green-500 to-orange-500 bg-clip-text text-transparent">
              Interest Rooms 🏠
            </h1>
            <p className="text-xl text-gray-400">
              Join themed communities with rotating interaction modes
            </p>
          </div>
          <button 
            className="btn-primary flex items-center gap-2"
            // The onClick for this will be handled inside the RoomsClient component
          >
            <span className="text-xl">+</span>
            Create Room
          </button>
        </div>

        {/* Mode Explanation */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">🔄 How Room Modes Work</h2>
          <p className="text-gray-400 mb-6">Each room rotates through different interaction modes weekly, keeping communities dynamic and engaging.</p>
          <div className="grid md:grid-cols-5 gap-4">
            {roomModes.map((mode) => (
              <div key={mode.mode} className="text-center p-4 bg-white/5 rounded-2xl">
                <div className="text-3xl mb-2">{mode.emoji}</div>
                <h3 className={`font-semibold capitalize text-${mode.color}-500 mb-1`}>
                  {mode.mode}
                </h3>
                <p className="text-xs text-gray-400">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>

        <RoomsClient initialRooms={rooms} initialUserRooms={userRooms} userId={user?.id} />
      </main>

    </div>
  );
}
