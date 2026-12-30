import { dish } from '@lucasmarkes/hairline';
import { Eye, EyeOff, LoaderCircle, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { LineFigure } from '@/components/line-figure';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTheme } from '@/features/theme/theme-provider';
import { logIn, signUp } from '@/lib/api';
import { writeTokens } from '@/lib/session';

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
    <main className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <section className="flex flex-col items-center px-6 py-5 sm:px-12">
        <header className="flex w-full max-w-sm items-center justify-between">
          <p className="text-lg font-bold tracking-tight">PingMe</p>
          <Button
            variant="ghost"
            size="icon-lg"
            className="-mr-2.5"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun /> : <Moon />}
          </Button>
        </header>

        <form onSubmit={submit} className="my-auto flex w-full max-w-sm flex-col gap-4 py-8">
          <h1 className="mb-2 text-3xl font-semibold tracking-tight">
            {isSigningUp ? 'Create your account' : 'Log in to PingMe'}
          </h1>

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
          <p className="text-sm text-muted-foreground">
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

      {/* Decoration only, so it is hidden from screen readers and dropped on small screens. */}
      <aside aria-hidden className="hidden items-center justify-center bg-surface p-12 lg:flex">
        <LineFigure draw={dish} play className="max-w-xl" />
      </aside>
    </main>
  );
};
