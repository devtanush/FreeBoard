// Edge can hand an app-window request to an existing process. In that case the
// process we started can exit while the window is loading or still open.
internal sealed class BrowserLifetime
{
    private static readonly TimeSpan LaunchGrace = TimeSpan.FromSeconds(25);
    private static readonly TimeSpan WindowTimeout = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan CloseGrace = TimeSpan.FromSeconds(3);
    private readonly object stateLock = new();
    private readonly Dictionary<Guid, long> windows = new();
    private long? lastWindowClosed;

    public void Update(Guid id, bool closed)
    {
        lock (stateLock)
        {
            if (!closed)
            {
                windows[id] = Environment.TickCount64;
                lastWindowClosed = null;
            }
            else if (windows.Remove(id) && windows.Count == 0)
            {
                lastWindowClosed = Environment.TickCount64;
            }
        }
    }

    public async Task WaitAsync(Task launcherExit, CancellationToken stopping)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(250));
        long? launcherExitedAt = null;
        try
        {
            while (await timer.WaitForNextTickAsync(stopping))
            {
                var now = Environment.TickCount64;
                if (launcherExit.IsCompleted) launcherExitedAt ??= now;
                lock (stateLock)
                {
                    if (lastWindowClosed is long closedAt)
                    {
                        if (now - closedAt >= CloseGrace.TotalMilliseconds) return;
                        continue;
                    }

                    if (launcherExitedAt is not long exitedAt) continue;
                    if (now - exitedAt < LaunchGrace.TotalMilliseconds) continue;
                    if (!windows.Values.Any(ping => now - ping < WindowTimeout.TotalMilliseconds)) return;
                }
            }
        }
        catch (OperationCanceledException) when (stopping.IsCancellationRequested) { }
    }
}
