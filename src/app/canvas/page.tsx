'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Layer {
  id: string;
  type: 'text' | 'image' | 'sticker' | 'voice' | 'sketch';
  content: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  color?: string;
  creator_id: string;
  creator_name: string;
  created_at: string;
}

interface Canvas {
  id: string;
  title: string;
  description: string;
  layers: Layer[];
  creator_id: string;
  room_id?: string;
  is_collaborative: boolean;
}

export default function CanvasPage() {
  const [canvases, setCanvases] = useState<Canvas[]>([]);
  const [selectedCanvas, setSelectedCanvas] = useState<Canvas | null>(null);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  // Create Canvas Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCanvas, setNewCanvas] = useState({
    title: '',
    description: '',
    is_collaborative: true
  });
  
  const canvasRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    checkUser();
    fetchCanvases();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }
    setUser(user);
  };

  const fetchCanvases = async () => {
    const { data, error } = await supabase
      .from('canvases')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      const canvasesWithParsedLayers = data.map(canvas => ({
        ...canvas,
        layers: Array.isArray(canvas.layers) ? canvas.layers : []
      }));
      setCanvases(canvasesWithParsedLayers);
      
      // Auto-select first canvas if none selected
      if (canvasesWithParsedLayers.length > 0 && !selectedCanvas) {
        setSelectedCanvas(canvasesWithParsedLayers[0]);
        setLayers(canvasesWithParsedLayers[0].layers);
      }
    }
    setLoading(false);
  };

  const createCanvas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('canvases')
        .insert({
          title: newCanvas.title,
          description: newCanvas.description,
          creator_id: user.id,
          is_collaborative: newCanvas.is_collaborative,
          layers: []
        })
        .select()
        .single();

      if (error) throw error;

      setNewCanvas({ title: '', description: '', is_collaborative: true });
      setShowCreateModal(false);
      fetchCanvases();
    } catch (error: any) {
      alert('Failed to create canvas: ' + error.message);
    }
  };

  const selectCanvas = (canvas: Canvas) => {
    setSelectedCanvas(canvas);
    setLayers(canvas.layers);
    setSelectedLayer(null);
  };

  const addTextLayer = async () => {
    const text = prompt('Enter text:');
    if (!text || !selectedCanvas || !user) return;

    const newLayer: Layer = {
      id: `layer_${Date.now()}`,
      type: 'text',
      content: text,
      x: Math.random() * 300,
      y: Math.random() * 200,
      color: '#ffffff',
      creator_id: user.id,
      creator_name: user.user_metadata?.username || user.email?.split('@')[0] || 'Anonymous',
      created_at: new Date().toISOString()
    };

    const updatedLayers = [...layers, newLayer];
    setLayers(updatedLayers);
    await updateCanvasLayers(updatedLayers);
  };

  const addStickerLayer = async () => {
    const stickers = ['🌟', '❤️', '🎉', '✨', '🚀', '💡', '🎨', '🔥', '💫', '🌈', '🎵', '📸'];
    const randomSticker = stickers[Math.floor(Math.random() * stickers.length)];
    
    if (!selectedCanvas || !user) return;

    const newLayer: Layer = {
      id: `layer_${Date.now()}`,
      type: 'sticker',
      content: randomSticker,
      x: Math.random() * 400,
      y: Math.random() * 300,
      creator_id: user.id,
      creator_name: user.user_metadata?.username || user.email?.split('@')[0] || 'Anonymous',
      created_at: new Date().toISOString()
    };

    const updatedLayers = [...layers, newLayer];
    setLayers(updatedLayers);
    await updateCanvasLayers(updatedLayers);
  };

  const addSketchLayer = async () => {
    if (!selectedCanvas || !user) return;

    // Simple sketch representation - in a real app you'd have a drawing interface
    const sketchData = `sketch_${Date.now()}`;
    
    const newLayer: Layer = {
      id: `layer_${Date.now()}`,
      type: 'sketch',
      content: '✏️ Sketch', // Placeholder - real implementation would store SVG data
      x: Math.random() * 350,
      y: Math.random() * 250,
      width: 100,
      height: 80,
      creator_id: user.id,
      creator_name: user.user_metadata?.username || user.email?.split('@')[0] || 'Anonymous',
      created_at: new Date().toISOString()
    };

    const updatedLayers = [...layers, newLayer];
    setLayers(updatedLayers);
    await updateCanvasLayers(updatedLayers);
  };

  const updateCanvasLayers = async (newLayers: Layer[]) => {
    if (!selectedCanvas) return;

    const { error } = await supabase
      .from('canvases')
      .update({
        layers: newLayers,
        updated_at: new Date().toISOString()
      })
      .eq('id', selectedCanvas.id);

    if (error) {
      console.error('Failed to update canvas:', error);
    }
  };

  const deleteLayer = async (layerId: string) => {
    const updatedLayers = layers.filter(layer => layer.id !== layerId);
    setLayers(updatedLayers);
    setSelectedLayer(null);
    await updateCanvasLayers(updatedLayers);
  };

  // Mouse handlers for dragging
  const handleMouseDown = (e: React.MouseEvent, layer: Layer) => {
    if (e.button !== 0) return; // Only left click
    
    setSelectedLayer(layer.id);
    setIsDragging(true);
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setDragOffset({
        x: e.clientX - rect.left - layer.x,
        y: e.clientY - rect.top - layer.y
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedLayer || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const newX = Math.max(0, Math.min(e.clientX - rect.left - dragOffset.x, rect.width - 100));
    const newY = Math.max(0, Math.min(e.clientY - rect.top - dragOffset.y, rect.height - 50));

    setLayers(layers.map(layer =>
      layer.id === selectedLayer
        ? { ...layer, x: newX, y: newY }
        : layer
    ));
  };

  const handleMouseUp = async () => {
    if (isDragging) {
      setIsDragging(false);
      await updateCanvasLayers(layers);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl">Loading canvases...</div>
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
          <div className="flex gap-6 items-center">
            <Link href="/dashboard" className="hover:text-green-500 transition">Dashboard</Link>
            <Link href="/rooms" className="hover:text-green-500 transition">Rooms</Link>
            <Link href="/canvas" className="text-green-500 font-semibold">Canvas</Link>
            <Link href="/profile" className="hover:text-green-500 transition">Profile</Link>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Canvas List Sidebar */}
          <div className="lg:w-80 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Collaborative Canvases</h2>
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary text-sm"
              >
                + New
              </button>
            </div>

            <div className="space-y-3">
              {canvases.map((canvas) => (
                <div
                  key={canvas.id}
                  onClick={() => selectCanvas(canvas)}
                  className={`card cursor-pointer transition-all hover:scale-105 ${
                    selectedCanvas?.id === canvas.id ? 'ring-2 ring-green-500' : ''
                  }`}
                >
                  <h3 className="font-semibold mb-2">{canvas.title}</h3>
                  <p className="text-sm text-gray-400 mb-3 line-clamp-2">{canvas.description}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">
                      {canvas.layers.length} layers
                    </span>
                    <span className="text-xs text-gray-500">
                      {canvas.is_collaborative ? '👥 Collab' : '👤 Solo'}
                    </span>
                  </div>
                </div>
              ))}
              
              {canvases.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <div className="text-4xl mb-2">🎨</div>
                  <p>No canvases yet. Create your first one!</p>
                </div>
              )}
            </div>
          </div>

          {/* Main Canvas Area */}
          <div className="flex-1">
            {selectedCanvas ? (
              <>
                {/* Canvas Header */}
                <div className="card mb-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h1 className="text-3xl font-bold mb-2">{selectedCanvas.title}</h1>
                      <p className="text-gray-400">{selectedCanvas.description}</p>
                    </div>
                    <div className="flex gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        selectedCanvas.is_collaborative 
                          ? 'bg-green-500/20 text-green-500' 
                          : 'bg-blue-500/20 text-blue-500'
                      }`}>
                        {selectedCanvas.is_collaborative ? '👥 Collaborative' : '👤 Solo'}
                      </span>
                    </div>
                  </div>

                  {/* Canvas Toolbar */}
                  <div className="flex flex-wrap gap-3">
                    <button onClick={addTextLayer} className="btn-primary text-sm">
                      📝 Add Text
                    </button>
                    <button onClick={addStickerLayer} className="btn-primary text-sm">
                      ✨ Add Sticker
                    </button>
                    <button onClick={addSketchLayer} className="btn-primary text-sm">
                      ✏️ Add Sketch
                    </button>
                    <button className="btn-primary text-sm">
                      🖼️ Add Image
                    </button>
                    <button className="btn-primary text-sm">
                      🎵 Add Voice
                    </button>
                  </div>
                </div>

                {/* Canvas Editor */}
                <div className="card">
                  <div
                    ref={canvasRef}
                    className="relative bg-gradient-to-br from-black to-gray-900 min-h-[600px] rounded-2xl overflow-hidden border-2 border-dashed border-white/20"
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                  >
                    {/* Canvas Layers */}
                    {layers.map((layer) => (
                      <div
                        key={layer.id}
                        className={`absolute cursor-move select-none transition-all ${
                          selectedLayer === layer.id ? 'ring-2 ring-green-500 ring-opacity-50' : ''
                        } ${isDragging && selectedLayer === layer.id ? 'scale-110 z-50' : 'hover:scale-105'}`}
                        style={{
                          left: `${layer.x}px`,
                          top: `${layer.y}px`,
                          width: layer.width ? `${layer.width}px` : 'auto',
                          height: layer.height ? `${layer.height}px` : 'auto'
                        }}
                        onMouseDown={(e) => handleMouseDown(e, layer)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLayer(layer.id);
                        }}
                      >
                        {/* Layer Content */}
                        <div className="p-2 rounded-lg bg-black/50 backdrop-blur-sm border border-white/10">
                          {layer.type === 'text' && (
                            <span className="text-white font-medium" style={{ color: layer.color }}>
                              {layer.content}
                            </span>
                          )}
                          {layer.type === 'sticker' && (
                            <span className="text-4xl">{layer.content}</span>
                          )}
                          {layer.type === 'sketch' && (
                            <div className="w-20 h-16 bg-white/10 rounded flex items-center justify-center">
                              <span className="text-2xl">✏️</span>
                            </div>
                          )}
                        </div>

                        {/* Layer Info Tooltip */}
                        <div className="absolute -top-8 left-0 bg-black/80 text-xs text-white px-2 py-1 rounded opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
                          by {layer.creator_name}
                        </div>
                      </div>
                    ))}

                    {/* Empty Canvas Message */}
                    {layers.length === 0 && (
                      <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                        <div className="text-center">
                          <div className="text-8xl mb-4">🎨</div>
                          <h3 className="text-2xl font-bold mb-2">Start Creating!</h3>
                          <p className="text-lg">Click the buttons above to add your first layer</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Layers Panel */}
                {layers.length > 0 && (
                  <div className="card mt-6">
                    <h3 className="text-xl font-semibold mb-4">Layers ({layers.length})</h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {layers.map((layer, index) => (
                        <div
                          key={layer.id}
                          className={`flex items-center justify-between p-3 rounded-xl transition ${
                            selectedLayer === layer.id 
                              ? 'bg-green-500/20 border border-green-500/50' 
                              : 'bg-white/5 hover:bg-white/10'
                          }`}
                          onClick={() => setSelectedLayer(layer.id)}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">
                              {layer.type === 'text' && '📝'}
                              {layer.type === 'sticker' && layer.content}
                              {layer.type === 'sketch' && '✏️'}
                              {layer.type === 'image' && '🖼️'}
                              {layer.type === 'voice' && '🎵'}
                            </span>
                            <div>
                              <p className="font-medium text-sm">
                                Layer {layers.length - index}
                              </p>
                              <p className="text-xs text-gray-400">
                                by {layer.creator_name} • {layer.type}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteLayer(layer.id);
                            }}
                            className="text-red-500 hover:text-red-400 text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="card text-center py-16">
                <div className="text-8xl mb-4">🎨</div>
                <h2 className="text-3xl font-bold mb-4">Welcome to Canvas!</h2>
                <p className="text-xl text-gray-400 mb-6">
                  Select a canvas from the sidebar or create a new one to start collaborating
                </p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="btn-primary text-lg"
                >
                  Create Your First Canvas
                </button>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Create Canvas Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-black border border-white/20 rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-6">Create New Canvas</h2>
            
            <form onSubmit={createCanvas} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Canvas Title</label>
                <input
                  type="text"
                  value={newCanvas.title}
                  onChange={(e) => setNewCanvas({ ...newCanvas, title: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-green-500 text-white"
                  placeholder="e.g., Weekend Adventure Memories"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <textarea
                  value={newCanvas.description}
                  onChange={(e) => setNewCanvas({ ...newCanvas, description: e.target.value })}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-green-500 text-white h-24 resize-none"
                  placeholder="What will you create together?"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="collaborative"
                  checked={newCanvas.is_collaborative}
                  onChange={(e) => setNewCanvas({ ...newCanvas, is_collaborative: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <label htmlFor="collaborative" className="text-sm">
                  Allow others to collaborate
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-3 bg-white/5 rounded-xl hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-primary"
                >
                  Create Canvas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
