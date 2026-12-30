import { Eye, EyeOff, LoaderCircle, MessageCircle, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTheme } from '@/features/theme/theme-provider';
import { logIn, signUp } from '@/lib/api';
import { writeTokens } from '@/lib/session';

const SAMPLE_BUBBLES = [
  { text: 'Are we still on for tonight?', mine: false },
  { text: 'Yes! 8 pm at the usual place.', mine: true },
  { text: 'Perfect. See you there 🙌', mine: false },
];

const readField = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

export const AuthPage = () => {
  const { theme, toggleTheme } = useTheme();
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: readField(form, 'email'),
      password: readField(form, 'password'),
    };
    setError(null);
    setIsPending(true);
    try {
      const session = isSigningUp
        ? await signUp({
            ...credentials,
            fullName: readField(form, 'fullName'),
            bio: readField(form, 'bio'),
          })
        : await logIn(credentials);
      writeTokens(session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong');
      setIsPending(false);
    }
  };

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <MessageCircle className="size-6" /> PingMe
        </p>
        <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
          {SAMPLE_BUBBLES.map((bubble, index) => (
            <motion.p
              key={bubble.text}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + index * 0.5 }}
              className={
                bubble.mine
                  ? 'self-end rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-neutral-900'
                  : 'self-start rounded-2xl rounded-bl-sm bg-white/15 px-4 py-2.5'
              }
            >
              {bubble.text}
            </motion.p>
          ))}
        </div>
        <h2 className="text-3xl font-semibold tracking-tight">Conversations, as they happen.</h2>
      </section>

      <section className="relative flex items-center justify-center p-6">
        <Button
          variant="ghost"
          size="icon-lg"
          className="absolute top-4 right-4"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun /> : <Moon />}
        </Button>

        <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4">
          <header className="mb-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {isSigningUp ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isSigningUp ? 'It takes less than a minute.' : 'Log in to continue to PingMe.'}
            </p>
          </header>

          {isSigningUp && (
            <div className="grid gap-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" name="fullName" autoComplete="name" required maxLength={60} />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSigningUp ? 'new-password' : 'current-password'}
                minLength={isSigningUp ? 8 : undefined}
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(shown => !shown)}
                className="absolute inset-y-0 right-0 px-3 text-muted-foreground"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
          {isSigningUp && (
            <div className="grid gap-2">
              <Label htmlFor="bio">Bio (optional)</Label>
              <Textarea id="bio" name="bio" maxLength={280} />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" disabled={isPending}>
            {isPending && <LoaderCircle className="animate-spin" />}
            {isSigningUp ? 'Create account' : 'Log in'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {isSigningUp ? 'Already have an account?' : 'New to PingMe?'}{' '}
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => {
                setIsSigningUp(value => !value);
                setError(null);
              }}
            >
              {isSigningUp ? 'Log in' : 'Create one'}
            </button>
          </p>
        </form>
      </section>
    </main>
  );
};
