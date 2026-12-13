using System.Runtime.InteropServices;
using System.Text;

internal sealed class WindowChrome(string token)
{
    private readonly object gate = new();
    private nint handle;
    private const int Style = -16;
    private const int Caption = 0x00C00000;
    public string Token { get; } = token;
    public bool Ready { get { lock (gate) return Attach(); } }

    private bool Attach()
    {
        if (handle != 0 && IsWindow(handle)) return true;
        handle = 0;
        EnumWindows((candidate, _) =>
        {
            var title = new StringBuilder(512);
            GetWindowText(candidate, title, title.Capacity);
            if (!title.ToString().Contains("FreeBoard [" + Token + "]", StringComparison.Ordinal)) return true;
            var type = new StringBuilder(64);
            GetClassName(candidate, type, type.Capacity);
            if (type.ToString() != "Chrome_WidgetWin_1") return true;
            var original = GetWindowLong(candidate, Style);
            SetWindowLong(candidate, Style, original & ~Caption);
            if ((GetWindowLong(candidate, Style) & Caption) != 0) return true;
            SetWindowPos(candidate, 0, 0, 0, 0, 0, 0x0037);
            var preference = 2;
            DwmSetWindowAttribute(candidate, 33, ref preference, sizeof(int));
            handle = candidate;
            return false;
        }, 0);
        return handle != 0;
    }

    public bool TryCommand(string command)
    {
        lock (gate)
        {
            if (!Attach()) return false;
            return command switch
            {
                "close" => PostMessage(handle, 0x0010, 0, 0),
                "minimize" => ShowWindowAsync(handle, 6),
                "maximize" => ShowWindowAsync(handle, IsZoomed(handle) ? 9 : 3),
                "drag" => StartDrag(),
                _ => false
            };
        }
    }

    private bool StartDrag()
    {
        if (!GetCursorPos(out var point)) return false;
        return PostMessage(handle, 0x00A1, 2, (nint)((point.X & 0xffff) | ((point.Y & 0xffff) << 16)));
    }

    [StructLayout(LayoutKind.Sequential)] private struct Point { public int X, Y; }
    private delegate bool WindowCallback(nint window, nint state);
    [DllImport("user32.dll")] private static extern bool EnumWindows(WindowCallback callback, nint state);
    [DllImport("user32.dll")] private static extern bool IsWindow(nint window);
    [DllImport("user32.dll")] private static extern bool IsZoomed(nint window);
    [DllImport("user32.dll")] private static extern bool GetCursorPos(out Point point);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] private static extern int GetWindowText(nint window, StringBuilder value, int capacity);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] private static extern int GetClassName(nint window, StringBuilder value, int capacity);
    [DllImport("user32.dll", EntryPoint="GetWindowLongW")] private static extern int GetWindowLong(nint window, int index);
    [DllImport("user32.dll", EntryPoint="SetWindowLongW")] private static extern int SetWindowLong(nint window, int index, int value);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(nint window, nint insertAfter, int x, int y, int w, int h, uint flags);
    [DllImport("user32.dll", EntryPoint="PostMessageW")] private static extern bool PostMessage(nint window, uint message, nint wParam, nint lParam);
    [DllImport("user32.dll")] private static extern bool ShowWindowAsync(nint window, int command);
    [DllImport("dwmapi.dll")] private static extern int DwmSetWindowAttribute(nint window, int attribute, ref int value, int size);
}
