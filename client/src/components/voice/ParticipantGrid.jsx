/**
 * Participant Grid Component
 * 
 * Responsive grid layout for voice channel participants
 * Automatically adjusts based on participant count
 */

import { useMemo } from 'react';
import ParticipantTile from './ParticipantTile';

const ParticipantGrid = ({
  participants = [],
  currentUserId,
  isAdmin = false,
  onKick,
  onMute,
  onPromote,
  onDemote,
  layout = 'grid' // 'grid' or 'spotlight'
}) => {
  // Calculate grid layout based on participant count
  const gridClass = useMemo(() => {
    const count = participants.length;

    if (count === 1) {
      return 'grid-cols-1';
    } else if (count === 2) {
      return 'grid-cols-1 md:grid-cols-2';
    } else if (count <= 4) {
      return 'grid-cols-2';
    } else if (count <= 6) {
      return 'grid-cols-2 md:grid-cols-3';
    } else if (count <= 9) {
      return 'grid-cols-2 md:grid-cols-3';
    } else if (count <= 16) {
      return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4';
    } else {
      return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';
    }
  }, [participants.length]);

  // Sort participants: current user first, then by role, then by name
  const sortedParticipants = useMemo(() => {
    return [...participants].sort((a, b) => {
      // Current user first
      if (a.id === currentUserId) return -1;
      if (b.id === currentUserId) return 1;

      // Then by role
      const roleOrder = { owner: 0, moderator: 1, participant: 2 };
      const roleA = roleOrder[a.role] || 2;
      const roleB = roleOrder[b.role] || 2;
      if (roleA !== roleB) return roleA - roleB;

      // Then by name
      return (a.displayName || '').localeCompare(b.displayName || '');
    });
  }, [participants, currentUserId]);

  if (participants.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center text-white/60">
          <div className="text-6xl mb-4">👥</div>
          <p className="text-lg">No participants yet</p>
          <p className="text-sm mt-2">Waiting for others to join...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6">
      <div className={`grid ${gridClass} gap-4 auto-rows-fr`}>
        {sortedParticipants.map((participant) => (
          <ParticipantTile
            key={participant.id}
            participant={participant}
            isCurrentUser={participant.id === currentUserId}
            isAdmin={isAdmin}
            onKick={onKick}
            onMute={onMute}
            onPromote={onPromote}
            onDemote={onDemote}
            videoStream={participant.videoStream}
            audioLevel={participant.audioLevel || 0}
          />
        ))}
      </div>

      {/* Pagination hint for many participants */}
      {participants.length > 25 && (
        <div className="mt-4 text-center text-white/60 text-sm">
          Showing {Math.min(25, participants.length)} of {participants.length} participants
        </div>
      )}
    </div>
  );
};

export default ParticipantGrid;
