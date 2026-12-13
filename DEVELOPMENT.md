# FreeBoard · development build
Your classroom. Your canvas. Unlimited space.

## Run on Windows
Extract the whole Windows folder. Keep the files together and open FreeBoard.exe. Requires Microsoft Edge, Windows PowerShell 5.1 and the x64 ASP.NET Core 10 runtime (included with the .NET 10 SDK). Use one instance at a time. The interface uses locally installed SF Pro or Inter when available, with the system font as a fallback.

Tap Pen again for ink width, color and pressure. Tap Eraser again to include shapes. Select a mark by its outline and drag the circular handle to resize. Use Lasso (L) to loop around multiple marks, then press Delete or use the toolbar button. Clear takes effect immediately and supports Undo. Every slide scrolls vertically without a fixed edge. Use Ctrl + wheel to zoom. The sun and moon button switches the interface appearance. Auto paper follows that preference. PDFs append as slides. Print exports the active PDF page or the visible board through the Windows print dialog.

Use Ctrl S to keep a named .freeboard file. Recovery tracks one active lesson in %LOCALAPPDATA%\FreeBoard. New and Open replace that recovery. Wait for the green dot before closing.

## Architecture and latest milestone
The empty workspace had .NET 10 and Edge available. The Windows host supplies embedded ES modules over a random loopback URL. No external services or npm dependencies. Canvas layers separate paper, visible vector marks and incremental pressure ink. Coordinates are stored in world space. Shared command history retains 500 operations. Windows.Data.Pdf renders pages to PNG with editable ink above them.

The current build adds infinite scrolling to every slide, lasso selection, glass styling and true quadratic ink curves. Version 1 lessons keep the original infinite canvas as slide 1, preserving its ink and position. There are 44 geometry choices, six explicit paper styles and an automatic paper style. The Slides menu renders previews of ink, shapes and PDF pages. Move left and Move right reorder thumbnails in place. Delete all starts with one blank slide and can be undone as one action. Ruled and grid spacing can be set per slide from 12 to 120 px. New pen input filters sideways wobble and small pressure changes before drawing pressure-sensitive curves. Adjust Handwriting smoothing in the Pen panel. The default is 80. The glass panels apply backdrop blur directly to the board. Paste screenshots with Ctrl + V or choose Insert image in the Lesson menu. Press T and click the board to enter or paste text. Select an image or text box to move it. Drag an image's corner handle to resize it, or drag a text box's right edge to rewrap its lines without changing the font size. The Pen panel can gently straighten long, nearly straight strokes on release.

## Development tests
Run from the project directory with the .NET 10 SDK and Node 24.

    dotnet build
    node tests/ink.mjs
    node tests/model.mjs
    node tests/browser.mjs
    node tests/launch.mjs

The launcher waits for the app window to report in if Edge hands off to another process. Closing the last window gives the local host a short grace period so quick reloads and pending saves can finish. The launch test simulates a handoff and quick reopen.

The Edge test uses synthetic PointerEvents and substitutes file handles and pointer capture. The Windows PDF converter runs on a generated two-page fixture. The 10,000-stroke benchmark covers bounds and serialization only.

## GAOMON MK10 Pro checklist · pending hardware
- Check all four corners and screen centre with Windows Ink enabled. Repeat at 100%, 150% display scaling and on the external monitor.
- Make slow light-to-heavy strokes at multiple curve settings. Check constant width with pressure off.
- Write fast loops, dots, subscripts and diagonals. Check the first and last samples, hover and lift.
- Cross the toolbar mid-stroke. Test loss of focus and reconnect. Verify no stuck ink or spurious connecting line.
- Pan, scroll and zoom around a mark at 50%, 100% and 300%. Check tip alignment and eraser targeting.
- Annotate a PDF, save, quit and reopen. Check geometry, pressure and page order. Repeat with mouse and touch independently.

## Open work
- Test physical devices, native dialogs, fullscreen, long lessons and app-window shutdown on Windows. Other platforms untested.
- PDF input up to 128 MiB, rendered pages up to 240 MiB combined. Embedded raster paper limits deep zoom. Printing handles one page at a time. Instruments are outline graphics.
- Optimize eraser scans and large-document recovery. Add recent files and persistent pen preferences. Check contrast after switching pages.
- Remote history and synchronization pending GitHub connectivity. Fetch and compare before integrating. No force pushes. Hold licensing, public README and release work for explicit approval.

## Appearance references

- [Apple Typography](https://developer.apple.com/design/human-interface-guidelines/typography) supplies the macOS text roles and leading. FreeBoard maps their logical sizes to CSS pixels and uses locally available fonts.
- [Apple Materials](https://developer.apple.com/design/human-interface-guidelines/materials) and [Dark Mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode) inform the light and dark glass tints, the denser treatment for text-heavy popovers, and the separate paper layer.
- [Apple’s design system overview](https://developer.apple.com/videos/play/wwdc2025/356/) uses rounded rectangles for compact macOS controls. Following [SwiftUI’s concentric corner rule](https://developer.apple.com/documentation/swiftui/edge/corner/style/concentric), nested radii subtract the inset from the container radius where their corners align. The outer CSS radii are FreeBoard values.
