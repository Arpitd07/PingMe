import { cn } from 'cn';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initialsOf } from '@/lib/format';
import type { PublicProfile } from '@/types/api';

interface UserAvatarProps {
  user: Pick<PublicProfile, 'fullName' | 'avatarUrl'>;
  isOnline?: boolean;
  className?: string;
}

export const UserAvatar = ({ user, isOnline = false, className }: UserAvatarProps) => (
  <span className="relative inline-flex shrink-0">
    <Avatar className={cn('size-10', className)}>
      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
      <AvatarFallback className="bg-accent font-medium text-accent-foreground">
        {initialsOf(user.fullName)}
      </AvatarFallback>
    </Avatar>
    {isOnline && (
      <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background bg-success" />
    )}
  </span>
);
