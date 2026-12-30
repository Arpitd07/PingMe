import { cn } from 'cn';
import { ImageIcon, LogOut, Moon, Search, Settings, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { UserAvatar } from '@/components/user-avatar';
import { useCurrentUser } from '@/features/auth/current-user';
import { useLogOut } from '@/features/auth/use-log-out';
import { ProfileDialog } from '@/features/profile/profile-dialog';
import { useTheme } from '@/features/theme/theme-provider';
import { formatListTime } from '@/lib/format';
import type { Chat } from '@/types/api';

import { useRealtime } from './realtime-context';
import { useChats } from './use-chats';

const Preview = ({ chat }: { chat: Chat }) => {
  const me = useCurrentUser();
  const { typingIds } = useRealtime();
  const { lastMessage } = chat;
  if (chat.user.isDeleted) return <span>Account deleted</span>;
  if (typingIds.has(chat.user.id)) return <span className="text-primary">typing…</span>;
  if (!lastMessage) return <span>No messages yet</span>;
  return (
    <>
      {lastMessage.senderId === me.id && 'You: '}
      {lastMessage.imageUrl && <ImageIcon className="mr-1 inline size-3.5 align-[-2px]" />}
      {lastMessage.text ?? 'Photo'}
    </>
  );
};

const ListSkeleton = () => (
  <div aria-label="Loading chats" role="status">
    {[0, 1, 2, 3].map(row => (
      <div key={row} className="flex animate-pulse items-center gap-3 px-2 py-2.5">
        <span className="size-11 shrink-0 rounded-full bg-muted" />
        <span className="grid flex-1 gap-2">
          <span className="h-3.5 w-1/2 rounded-sm bg-muted" />
          <span className="h-3 w-3/4 rounded-sm bg-muted" />
        </span>
      </div>
    ))}
  </div>
);

const ChatRow = ({ chat }: { chat: Chat }) => {
  const { onlineIds } = useRealtime();
  return (
    <motion.li layout="position">
      <NavLink
        to={`/chat/${chat.user.id}`}
        className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted aria-[current=page]:bg-accent"
      >
        <UserAvatar user={chat.user} isOnline={onlineIds.has(chat.user.id)} className="size-11" />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={cn('truncate', chat.unreadCount > 0 ? 'font-bold' : 'font-medium')}>
              {chat.user.fullName}
            </span>
            {chat.lastMessage && (
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatListTime(chat.lastMessage.createdAt)}
              </span>
            )}
          </span>
          <span className="flex items-center justify-between gap-2">
            <span
              className={cn(
                'truncate text-sm',
                chat.unreadCount > 0 ? 'font-medium text-foreground' : 'text-muted-foreground',
              )}
            >
              <Preview chat={chat} />
            </span>
            {chat.unreadCount > 0 && (
              <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 font-medium text-primary-foreground">
                {chat.unreadCount}
              </span>
            )}
          </span>
        </span>
      </NavLink>
    </motion.li>
  );
};

export const ChatSidebar = () => {
  const me = useCurrentUser();
  const logOut = useLogOut();
  const { theme, toggleTheme } = useTheme();
  const { data: chats, isPending, isError, refetch } = useChats();
  const [search, setSearch] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const term = search.trim().toLowerCase();
  const shown = chats?.filter(chat => chat.user.fullName.toLowerCase().includes(term)) ?? [];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-1 px-4">
        <h1 className="flex-1 text-xl font-bold tracking-tight">Chats</h1>
        <Button variant="ghost" size="icon-lg" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun /> : <Moon />}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Your account" className="rounded-full">
            <UserAvatar user={me} className="size-9" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onSelect={() => setIsEditingProfile(true)}>
              <Settings /> Edit profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void logOut()}>
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="relative px-4 pb-2">
        <Search className="pointer-events-none absolute top-3 left-7 size-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Search people"
          aria-label="Search people"
          className="bg-background pl-9"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {isPending && <ListSkeleton />}
        {isError && (
          <div className="mt-8 text-center text-sm text-muted-foreground">
            <p>Could not load your chats.</p>
            <Button variant="link" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        )}
        <ul>
          {shown.map(chat => (
            <ChatRow key={chat.user.id} chat={chat} />
          ))}
        </ul>
        {chats && shown.length === 0 && (
          <p className="mt-8 px-4 text-center text-sm text-muted-foreground">
            {term ? 'No one matches that name.' : 'No one else is here yet. Invite a friend.'}
          </p>
        )}
      </div>

      <ProfileDialog open={isEditingProfile} onOpenChange={setIsEditingProfile} />
    </div>
  );
};
