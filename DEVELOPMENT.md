# FreeBoard · development
Plan: establish Windows shell and vector coordinates, verify pressure ink, add classroom tools and history, then documents, PDF and workflow testing.
The workspace started empty. Remote inspection is pending DNS access. No release planned until explicit sign-off.
Use .NET 10 and Edge with dependency-free ES modules and TypeScript data declarations. No Rust or npm available. World coordinates are independent of device scale. Keep transient pointer samples off the document until commit.
Milestone 1 — desktop shell builds and basic canvas runs from embedded resources. Node tests cover pressure, fallback, zoom and incremental replay. Next up are layered rendering and teaching tools.
Milestone 2 — layered renderer, 44 geometry tools, slides, selection, edit history and recovery. Node tests cover model operations and a 10,000-stroke round trip. Pending Windows PDF conversion and end-to-end testing.
Milestone 3 — PDF pages render through Windows.Data.Pdf. Headless Edge passed synthetic pointer workflows and annotation recovery against the local .NET host.
