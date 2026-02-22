import { getCurrentUser } from "@/lib/getUser";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { exercise, reps, goodReps, badReps, duration, calories } = await req.json();

    if (reps == null || !exercise) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const session = await prisma.workoutSession.create({
      data: {
        userId: user.id,
        exercise,
        reps,
        goodReps,
        badReps,
        duration,
        calories,
      },
    });

    return NextResponse.json({ success: true, session });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
