export default function NotificationsPage() {
  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            NightOps OS
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Notifications
          </h1>
          <p className="mt-2 text-muted-foreground">
            Review venue alerts, operational updates, and items requiring attention.
          </p>
        </header>

        <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-medium">No new notifications</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            New operational alerts will appear here as they arrive.
          </p>
        </section>
      </div>
    </main>
  );
}
