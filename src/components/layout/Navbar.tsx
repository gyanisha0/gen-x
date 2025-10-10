import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

export const Navbar = () => {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold text-slate-900">
              Gen-X
            </Link>
            
            <div className="ml-10 flex items-center space-x-4">
              <Link
                href="/rooms"
                className="text-slate-500 hover:text-slate-700"
              >
                Rooms
              </Link>
              <Link
                href="/canvas"
                className="text-slate-500 hover:text-slate-700"
              >
                Canvas
              </Link>
              <Link
                href="/time-capsules"
                className="text-slate-500 hover:text-slate-700"
              >
                Time Capsules
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <Link
              href="/profile"
              className="text-slate-500 hover:text-slate-700"
            >
              Profile
            </Link>
            <button
              onClick={handleSignOut}
              className="text-slate-500 hover:text-slate-700"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};