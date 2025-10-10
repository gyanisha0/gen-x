-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Profiles table (extend auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  mood_status TEXT,
  mood_color TEXT DEFAULT '#10B981',
  mood_emoji TEXT DEFAULT '😊',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  settings JSONB DEFAULT '{}'::jsonb,
  social_links JSONB DEFAULT '{}'::jsonb
);

-- Rooms table
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  theme TEXT NOT NULL,
  current_mode TEXT DEFAULT 'discussion',
  mode_changes_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  member_count INTEGER DEFAULT 0,
  is_private BOOLEAN DEFAULT false,
  cover_image_url TEXT,
  rules TEXT[],
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Room members table
CREATE TABLE IF NOT EXISTS public.room_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',
  permissions JSONB DEFAULT '{}'::jsonb,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_active_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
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
  thumbnail_url TEXT,
  version INTEGER DEFAULT 1,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Canvas versions table (for version control)
CREATE TABLE IF NOT EXISTS public.canvas_versions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  canvas_id UUID REFERENCES canvases(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  layers JSONB NOT NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(canvas_id, version)
);

-- Time capsules table
CREATE TABLE IF NOT EXISTS public.time_capsules (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  media_urls TEXT[],
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
  unlock_date TIMESTAMP WITH TIME ZONE NOT NULL,
  is_unlocked BOOLEAN DEFAULT false,
  recipients UUID[],
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  unlocked_at TIMESTAMP WITH TIME ZONE
);

-- Room messages table
CREATE TABLE IF NOT EXISTS public.room_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  type TEXT DEFAULT 'text',
  media_urls TEXT[],
  metadata JSONB DEFAULT '{}'::jsonb,
  is_edited BOOLEAN DEFAULT false,
  edited_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Message reactions table
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  message_id UUID REFERENCES room_messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(message_id, user_id, emoji)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT false,
  link TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE
);

-- Room invites table
CREATE TABLE IF NOT EXISTS public.room_invites (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  inviter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  invitee_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending',
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  responded_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(room_id, invitee_id)
);

-- User relationships table
CREATE TABLE IF NOT EXISTS public.user_relationships (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  related_user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, related_user_id)
);

-- User achievements table
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_type TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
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
ALTER TABLE canvas_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- Grant permissions to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Basic read permissions for anonymous users
GRANT SELECT ON profiles TO anon;
GRANT SELECT ON rooms TO anon;
GRANT SELECT ON room_members TO anon;
GRANT SELECT ON canvases TO anon;
GRANT SELECT ON canvas_versions TO anon;

-- RLS Policies for profiles
CREATE POLICY "Public profiles are viewable by everyone" ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for rooms
CREATE POLICY "Public rooms are viewable by everyone" ON rooms
  FOR SELECT USING (NOT is_private OR EXISTS (
    SELECT 1 FROM room_members WHERE room_id = id AND user_id = auth.uid()
  ));

CREATE POLICY "Authenticated users can create rooms" ON rooms
  FOR INSERT WITH CHECK (auth.uid() = creator_id AND auth.role() = 'authenticated');

CREATE POLICY "Room creators can update their rooms" ON rooms
  FOR UPDATE USING (creator_id = auth.uid());

CREATE POLICY "Room creators can delete their rooms" ON rooms
  FOR DELETE USING (creator_id = auth.uid());

-- RLS Policies for room_members
CREATE POLICY "Room members are viewable by room members" ON room_members
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM room_members WHERE room_id = room_members.room_id AND user_id = auth.uid()
  ));

CREATE POLICY "Users can join rooms" ON room_members
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND 
    auth.role() = 'authenticated' AND
    (
      SELECT NOT is_private 
      FROM rooms 
      WHERE id = room_id
      OR EXISTS (
        SELECT 1 
        FROM room_invites 
        WHERE room_id = room_members.room_id 
        AND invitee_id = auth.uid() 
        AND status = 'accepted'
      )
    )
  );

CREATE POLICY "Users can leave rooms" ON room_members
  FOR DELETE USING (user_id = auth.uid());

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

-- RLS Policies for canvas_versions
CREATE POLICY "Canvas versions are viewable by canvas viewers" ON canvas_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM canvases
      WHERE id = canvas_id AND (
        creator_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM room_members
          WHERE room_id = canvases.room_id AND user_id = auth.uid()
        )
      )
    )
  );

-- RLS Policies for room_messages
CREATE POLICY "Messages are viewable by room members" ON room_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_id = room_messages.room_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Room members can send messages" ON room_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_id = room_messages.room_id AND user_id = auth.uid()
    )
  );

-- RLS Policies for message_reactions
CREATE POLICY "Reactions are viewable by room members" ON message_reactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM room_messages m
      JOIN room_members rm ON m.room_id = rm.room_id
      WHERE m.id = message_id AND rm.user_id = auth.uid()
    )
  );

CREATE POLICY "Room members can react to messages" ON message_reactions
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM room_messages m
      JOIN room_members rm ON m.room_id = rm.room_id
      WHERE m.id = message_id AND rm.user_id = auth.uid()
    )
  );

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can mark their notifications as read" ON notifications
  FOR UPDATE USING (user_id = auth.uid());

-- RLS Policies for room_invites
CREATE POLICY "Users can view their room invites" ON room_invites
  FOR SELECT USING (invitee_id = auth.uid() OR inviter_id = auth.uid());

CREATE POLICY "Room members can create invites" ON room_invites
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM room_members
      WHERE room_id = room_invites.room_id 
      AND user_id = auth.uid()
      AND role IN ('admin', 'moderator')
    )
  );

-- RLS Policies for user_relationships
CREATE POLICY "Users can view their relationships" ON user_relationships
  FOR SELECT USING (user_id = auth.uid() OR related_user_id = auth.uid());

CREATE POLICY "Users can manage their relationships" ON user_relationships
  FOR ALL USING (user_id = auth.uid());

-- RLS Policies for user_achievements
CREATE POLICY "Achievements are publicly viewable" ON user_achievements
  FOR SELECT USING (true);

CREATE POLICY "System can create achievements" ON user_achievements
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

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