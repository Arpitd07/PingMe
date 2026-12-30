import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { deleteAccount } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import { clearTokens } from '@/lib/session';

export const DeleteAccountForm = ({
  warningId,
  onCancel,
}: {
  warningId: string;
  onCancel: () => void;
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsDeleting(true);
    try {
      await deleteAccount({ password });
      // The login screen alone would look like an ordinary log out.
      toast.success('Your account was deleted');
      clearTokens();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not reach PingMe. Try again.');
      setIsDeleting(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <p id={warningId} className="text-sm">
        You are signed out at once and cannot get back in. The people you chatted with can still
        read your messages for a day. Then your messages and photos are erased. This cannot be
        undone.
      </p>
      <div className="grid gap-2">
        <Label htmlFor="delete-password">Your password</Label>
        <Input
          id="delete-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
          autoFocus
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" size="lg" disabled={isDeleting}>
          {isDeleting && <LoaderCircle className="animate-spin" />}
          Delete my account
        </Button>
      </div>
    </form>
  );
};
