import { getCurrentUser } from "@/lib/getUser";
import PoseTracker from "../app/components/PoseTracker";
import TextType from "@/components/ui/text-type";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navbar */}
      <header className="border-b border-border/50 px-8 py-4 flex items-center justify-between">
        <Link href="/" className="text-xl font-black tracking-widest text-primary uppercase hover:opacity-80 transition-opacity">
          GymSense
        </Link>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-muted-foreground">{user.email}</span>
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Register</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-6 py-24 gap-6">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground font-medium">
          AI-Powered Fitness
        </p>
        <h1 className="text-6xl sm:text-7xl font-black tracking-widest text-primary uppercase">
          GymSense
        </h1>
        <div className="max-w-2xl text-lg sm:text-xl text-muted-foreground font-light leading-relaxed min-h-16">
          <TextType
            text="Train with intelligence. An AI-powered workout tracker that monitors your form, counts reps, and visualizes your fitness progress in real time."
            typingSpeed={35}
            loop={false}
            showCursor
            cursorCharacter="|"
            cursorClassName="text-primary"
          />
        </div>
        {!user && (
          <div className="flex gap-3 mt-2">
            <Button asChild>
              <Link href="/register">Get Started</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        )}
      </section>

      {/* Camera / Tracker — only for logged-in users */}
      {user && (
        <section className="flex flex-col items-center gap-4 pb-16 px-4">
          <div className="w-full max-w-4xl rounded-xl border border-border/50 overflow-hidden bg-black">
            <PoseTracker />
          </div>
          <p className="text-xs text-muted-foreground">
            Point your camera at yourself and start your workout. Reps are tracked automatically.
          </p>
        </section>
      )}
    </div>
  );
}
  