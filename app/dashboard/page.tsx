import { getCurrentUser } from "@/lib/getUser";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navbar */}
      <header className="border-b border-border/50 px-8 py-4 flex items-center justify-between">
        <span className="text-xl font-black tracking-widest text-primary uppercase">GymSense</span>
        <span className="text-sm text-muted-foreground">{user.email}</span>
      </header>

      <main className="max-w-5xl mx-auto px-8 py-10 space-y-8">
        {/* Welcome */}
        <div>
          <h1 className="text-4xl font-bold tracking-tight">
            Welcome back, <span className="text-primary">{user.name}</span> 👋
          </h1>
          <p className="text-muted-foreground mt-2">
            Here&apos;s an overview of your fitness progress.
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Total Workouts</p>
              <p className="text-4xl font-bold mt-1">—</p>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Total Reps</p>
              <p className="text-4xl font-bold mt-1">—</p>
            </CardContent>
          </Card>
          <Card className="border-border/50">
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground uppercase tracking-wide">Good Form %</p>
              <p className="text-4xl font-bold mt-1 text-primary">—</p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
