'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';

export default function RoomDetailPage() {
  const [room, setRoom] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (params.id) {
      fetchRoom();
    }
  }, [params.id]);

  const fetchRoom = async () => {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', params.id)
      .single();

    if (data) {
      setRoom(data);
    } else if (error) {
      router.push('/rooms');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl">Loading room...</div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Room Not Found</h1>
          <Link href="/rooms" className="btn-primary">
            Back to Rooms
          </Link>
        </div>
      </div>
    );
  }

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
          <Link href="/rooms" className="text-green-500 hover:underline">
            ← Back to Rooms
          </Link>
        </nav>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Room Header */}
          <div className="card mb-8">
            <h1 className="text-4xl font-bold mb-4">{room.theme} {room.name}</h1>
            <p className="text-xl text-gray-400 mb-6">{room.description}</p>
            
            <div className="flex items-center gap-6">
              <span className="text-lg">👥 {room.member_count} members</span>
              <span className="text-lg capitalize">🎭 {room.current_mode} mode</span>
            </div>
          </div>

          {/* Room Content Placeholder */}
          <div className="card text-center py-12">
            <h2 className="text-2xl font-bold mb-4">Welcome to {room.name}!</h2>
            <p className="text-gray-400 mb-6">
              This room is currently in <strong>{room.current_mode}</strong> mode.
            </p>
            <div className="text-6xl mb-4">🚧</div>
            <p className="text-gray-400">
              Room content and interactions coming soon in the next update!
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
