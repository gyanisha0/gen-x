-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extend auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  mood_status TEXT,
  mood_color TEXT DEFAULT '#10B981',
  mood_emoji TEXT DEFAULT '😊',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Rooms table
CREATE TABLE IF NOT EXISTS rooms (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  theme TEXT NOT NULL,
  current_mode TEXT DEFAULT 'discussion',
  mode_changes_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  member_count INTEGER DEFAULT 0,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Room members table
CREATE TABLE IF NOT EXISTS room_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(room_id, user_id)
);

-- Canvases table
CREATE TABLE IF NOT EXISTS public.canvases (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
  is_collaborative BOOLEAN DEFAULT true,
  layers JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Time capsules table
CREATE TABLE IF NOT EXISTS time_capsules (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  media_urls TEXT[],
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  unlock_date TIMESTAMP WITH TIME ZONE NOT NULL,
  is_unlocked BOOLEAN DEFAULT false,
  recipients UUID[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT false,
  link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Helper Functions for Room Member Count Management
CREATE OR REPLACE FUNCTION increment_room_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE rooms
  SET member_count = member_count + 1
  WHERE id = NEW.room_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION decrement_room_member_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE rooms
  SET member_count = member_count - 1
  WHERE id = OLD.room_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION recalculate_room_member_count(room_uuid UUID)
RETURNS void AS $$
BEGIN
  UPDATE rooms
  SET member_count = (
    SELECT COUNT(*)
    FROM room_members
    WHERE room_id = room_uuid
  )
  WHERE id = room_uuid;
END;
$$ LANGUAGE plpgsql;

-- Triggers for Room Member Count Management
CREATE TRIGGER room_member_added
  AFTER INSERT ON room_members
  FOR EACH ROW
  EXECUTE FUNCTION increment_room_member_count();

CREATE TRIGGER room_member_removed
  AFTER DELETE ON room_members
  FOR EACH ROW
  EXECUTE FUNCTION decrement_room_member_count();

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE canvases ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Grant permissions to authenticated users
GRANT ALL ON profiles TO authenticated, anon;
GRANT ALL ON rooms TO authenticated, anon;
GRANT ALL ON room_members TO authenticated, anon;
GRANT ALL ON canvases TO authenticated, anon;
GRANT ALL ON time_capsules TO authenticated, anon;
GRANT ALL ON notifications TO authenticated, anon;

-- Grant sequence permissions
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;

-- RLS Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for rooms
CREATE POLICY "Public rooms are viewable by everyone" ON rooms
  FOR SELECT USING (is_private = false OR EXISTS (
    SELECT 1 FROM room_members WHERE room_id = rooms.id AND user_id = auth.uid()
  ));

CREATE POLICY "Authenticated users can create rooms" ON rooms
  FOR INSERT WITH CHECK (auth.uid() = creator_id AND auth.role() = 'authenticated');

CREATE POLICY "Room creators can update their rooms" ON rooms
  FOR UPDATE USING (auth.uid() = creator_id);

-- RLS Policies for room_members
CREATE POLICY "Users can view room members for joined rooms" ON room_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_members rm2 WHERE rm2.room_id = room_members.room_id AND rm2.user_id = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM rooms WHERE id = room_members.room_id AND is_private = false
    )
  );

CREATE POLICY "Users can join rooms" ON room_members
  FOR INSERT WITH CHECK (auth.uid() = user_id AND auth.role() = 'authenticated');

CREATE POLICY "Users can leave rooms" ON room_members
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for canvases
CREATE POLICY "Canvases are viewable by room members" ON canvases
  FOR SELECT USING (
    creator_id = auth.uid() OR
    room_id IS NULL OR
    EXISTS (
      SELECT 1 FROM room_members 
      WHERE room_id = canvases.room_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create canvases" ON canvases
  FOR INSERT WITH CHECK (
    auth.uid() = creator_id AND 
    auth.role() = 'authenticated' AND
    (room_id IS NULL OR EXISTS (
      SELECT 1 FROM room_members 
      WHERE room_id = canvases.room_id AND user_id = auth.uid()
    ))
  );

CREATE POLICY "Canvas creators and collaborators can update" ON canvases
  FOR UPDATE USING (
    creator_id = auth.uid() OR
    (is_collaborative AND EXISTS (
      SELECT 1 FROM room_members 
      WHERE room_id = canvases.room_id AND user_id = auth.uid()
    ))
  );

CREATE POLICY "Canvas creators can delete" ON canvases
  FOR DELETE USING (creator_id = auth.uid());

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own notifications" ON notifications
  FOR INSERT WITH CHECK (auth.uid() = user_id AND auth.role() = 'authenticated');

-- Sample Data Population
DO $$ 
DECLARE
    room_id1 UUID;
    room_id2 UUID;
    room_id3 UUID;
BEGIN
    -- Create sample rooms
    INSERT INTO rooms (id, name, description, theme, current_mode, creator_id)
    VALUES 
        (
            uuid_generate_v4(),
            'Creative Corner',
            'A space for artists and creators to share their work and collaborate',
            'art',
            'discussion',
            (SELECT id FROM profiles LIMIT 1)
        ) RETURNING id INTO room_id1;

    INSERT INTO rooms (id, name, description, theme, current_mode, creator_id)
    VALUES 
        (
            uuid_generate_v4(),
            'Tech Hub',
            'Discuss the latest in technology, programming, and innovation',
            'technology',
            'collaboration',
            (SELECT id FROM profiles LIMIT 1)
        ) RETURNING id INTO room_id2;

    INSERT INTO rooms (id, name, description, theme, current_mode, is_private, creator_id)
    VALUES 
        (
            uuid_generate_v4(),
            'Book Club',
            'Monthly book discussions and literary conversations',
            'literature',
            'discussion',
            false,
            (SELECT id FROM profiles LIMIT 1)
        ) RETURNING id INTO room_id3;

    -- Call recalculate function for each room to ensure correct member counts
    PERFORM recalculate_room_member_count(room_id1);
    PERFORM recalculate_room_member_count(room_id2);
    PERFORM recalculate_room_member_count(room_id3);
END $$;
-- Check which tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
