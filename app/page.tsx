import PoseTracker from '../app/components/PoseTracker';

export default function Home() {
  return (
    <main className="h-screen flex items-center justify-center bg-black text-white">
      <h1 className="text-3xl font-bold">AI Voice Gym</h1>
      <PoseTracker />
    </main>
  );
}
  