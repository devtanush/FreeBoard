# FreeBoard · development build
Your classroom. Your canvas. Unlimited space.

## Run on Windows
Extract the whole Windows folder. Keep the files together and open FreeBoard.exe. Requires Microsoft Edge, Windows PowerShell 5.1 and the x64 ASP.NET Core 10 runtime (included with the .NET 10 SDK). Use one instance at a time.

Tap Pen again for ink width, color and pressure. Tap Eraser again to include shapes. Select a mark by its outline and drag the circular handle to resize. Scroll vertically or use Ctrl + wheel to zoom. Switch between Slides and Canvas at bottom left. PDFs append as slides. Print exports the active PDF page or the visible board through the Windows print dialog.

Use Ctrl S to keep a named .freeboard file. Recovery tracks one active lesson in %LOCALAPPDATA%\FreeBoard. New and Open replace that recovery. Wait for the green dot before closing.

## Architecture and latest milestone
The empty workspace had .NET 10 and Edge available. The Windows host supplies embedded ES modules over a random loopback URL. No external services or npm dependencies. Canvas layers separate paper, visible vector marks and incremental pressure ink. Coordinates are stored in world space. Shared command history retains 500 operations. Windows.Data.Pdf renders pages to PNG with editable ink above them.

The current build adds bounded live-ink commits, startup recovery protection and tested PDF lesson round trips. It includes 44 geometry choices, six paper styles, infinite navigation, independent slides, selection, erasing and document saving.

## Development tests
Run from the project directory with the .NET 10 SDK and Node 24.

    dotnet build
    node tests/ink.mjs
    node tests/model.mjs
    node tests/browser.mjs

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
