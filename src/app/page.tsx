import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full glass z-50">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold bg-gradient-to-r from-accent-green to-accent-orange bg-clip-text text-transparent">
            Gen-X
          </div>
          <div className="flex gap-6 items-center">
            <Link href="#features" className="hover:text-accent-green transition">
              Features
            </Link>
            <Link href="#about" className="hover:text-accent-green transition">
              About
            </Link>
            <Link href="/login" className="btn-primary">
              Login
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 pt-32 pb-20">
        <div className="text-center max-w-4xl mx-auto">
          <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-accent-green via-accent-orange to-accent-green bg-clip-text text-transparent animate-pulse">
            Create Together. Not Just Scroll.
          </h1>
          <p className="text-xl text-gray-400 mb-8">
            A revolutionary social platform for creators and communities who value depth over engagement metrics.
          </p>
          <Link href="/signup" className="btn-primary text-lg">
            Get Started Free
          </Link>
        </div>

        {/* Features Grid */}
        <div id="features" className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-20">
          <div className="card">
            <div className="text-4xl mb-4">🎨</div>
            <h3 className="text-xl font-semibold mb-2 text-accent-green">Collab Canvas</h3>
            <p className="text-gray-400">Create multi-layered collaborative posts with photos, voice notes, and more.</p>
          </div>
          
          <div className="card">
            <div className="text-4xl mb-4">🏠</div>
            <h3 className="text-xl font-semibold mb-2 text-accent-orange">Interest Rooms</h3>
            <p className="text-gray-400">Join themed micro-communities with rotating interaction modes.</p>
          </div>
          
          <div className="card">
            <div className="text-4xl mb-4">💫</div>
            <h3 className="text-xl font-semibold mb-2 text-accent-green">Mood Beacons</h3>
            <p className="text-gray-400">Share real-time emotional presence with ambient indicators.</p>
          </div>
          
          <div className="card">
            <div className="text-4xl mb-4">⏰</div>
            <h3 className="text-xl font-semibold mb-2 text-accent-orange">Time Capsules</h3>
            <p className="text-gray-400">Schedule content to unlock at future dates.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
