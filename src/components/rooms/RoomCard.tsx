import React from 'react';
import { Card } from '../shared/Card';
import { Button } from '../shared/Button';

interface Room {
  id: string;
  name: string;
  description: string;
  theme: string;
  member_count: number;
  is_private: boolean;
  creator_id: string;
}

interface RoomCardProps {
  room: Room;
  onJoin?: (roomId: string) => void;
  onLeave?: (roomId: string) => void;
  isMember?: boolean;
  isLoading?: boolean;
}

export const RoomCard: React.FC<RoomCardProps> = ({
  room,
  onJoin,
  onLeave,
  isMember,
  isLoading
}) => {
  return (
    <Card className="flex flex-col space-y-4">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{room.name}</h3>
          {room.is_private && (
            <span className="text-sm text-slate-500">Private</span>
          )}
        </div>
        <p className="text-sm text-slate-600">{room.description}</p>
      </div>
      
      <div className="flex items-center space-x-4 text-sm text-slate-500">
        <span>{room.member_count} members</span>
        <span>Theme: {room.theme}</span>
      </div>

      {onJoin && onLeave && (
        <div className="flex justify-end">
          <Button
            variant={isMember ? 'outline' : 'primary'}
            onClick={() => isMember ? onLeave(room.id) : onJoin(room.id)}
            isLoading={isLoading}
          >
            {isMember ? 'Leave Room' : 'Join Room'}
          </Button>
        </div>
      )}
    </Card>
  );
};