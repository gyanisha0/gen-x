'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const moodOptions = [
  { emoji: '😊', color: '#10B981', status: 'Feeling creative' },
  { emoji: '💪', color: '#F59E0B', status: 'Working hard' },
  { emoji: '🎵', color: '#8B5CF6', status: 'Vibing to music' },
  { emoji: '📚', color: '#3B82F6', status: 'Learning something new' },
  { emoji: '🎮', color: '#EF4444', status: 'Gaming time' },
  { emoji: '😴', color: '#6B7280', status: 'Need coffee' },
];

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [selectedMood, setSelectedMood] = useState(moodOptions[0]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profile) {
      setProfile(profile);
      // Set current mood if exists
      const currentMood = moodOptions.find(
        m => m.emoji === profile.mood_emoji && m.color === profile.mood_color
      );
      if (currentMood) setSelectedMood(currentMood);
    }
    setLoading(false);
  };

  const updateMood = async (mood: typeof moodOptions[0]) => {
    if (!profile) return;

    const { error } = await supabase
      .from('profiles')
      .update({
        mood_emoji: mood.emoji,
        mood_color: mood.color,
        mood_status: mood.status,
        updated_at: new Date().toISOString()
      })
      .eq('id', profile.id);

    if (!error) {
      setSelectedMood(mood);
      setProfile({ ...profile, ...mood });
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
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
          <div className="flex gap-6 items-center">
            <Link href="/dashboard" className="hover:text-green-500 transition">Dashboard</Link>
            <Link href="/profile" className="text-green-500">Profile</Link>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-6 py-8">
        <h1 className="text-4xl font-bold mb-8">Your Living Profile 🌟</h1>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Current Mood Display */}
          <div className="card">
            <h2 className="text-2xl font-semibold mb-6">Current Mood Beacon</h2>
            <div className="text-center">
              <div 
                className="w-32 h-32 rounded-full flex items-center justify-center text-6xl mx-auto mb-4 shadow-2xl"
                style={{ backgroundColor: selectedMood.color }}
              >
                {selectedMood.emoji}
              </div>
              <p className="text-xl font-semibold">{selectedMood.status}</p>
              <p className="text-gray-400 mt-2">This is what your friends see</p>
            </div>
          </div>

          {/* Mood Selection */}
          <div className="card">
            <h2 className="text-2xl font-semibold mb-6">Update Your Mood</h2>
            <div className="grid grid-cols-3 gap-4">
              {moodOptions.map((mood, index) => (
                <button
                  key={index}
                  onClick={() => updateMood(mood)}
                  className={`p-4 rounded-2xl transition flex flex-col items-center gap-2 hover:scale-105 ${
                    selectedMood.emoji === mood.emoji 
                      ? 'ring-2 ring-green-500 bg-white/10' 
                      : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
                    style={{ backgroundColor: mood.color }}
                  >
                    {mood.emoji}
                  </div>
                  <span className="text-xs text-center">{mood.status}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Profile Stats */}
        <div className="card mt-8">
          <h2 className="text-2xl font-semibold mb-6">Your Gen-X Stats</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-500">12</div>
              <p className="text-gray-400">Canvases Created</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-500">5</div>
              <p className="text-gray-400">Rooms Joined</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-500">3</div>
              <p className="text-gray-400">Time Capsules</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-500">28</div>
              <p className="text-gray-400">Friends</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
