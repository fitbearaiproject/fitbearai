export default function Home() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Fitbear AI</h1>
      <p className="text-muted-foreground">
        India-first health, fitness, and nutrition assistant.
      </p>
      <div className="flex gap-3">
        <a href="/login" className="underline">Log in</a>
        <a href="/signup" className="underline">Create account</a>
      </div>
    </div>
  );
}



