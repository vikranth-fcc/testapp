# Production Module

## Processes

Production control, bills of materials (BOM), routes and operations, resources and resource groups, production orders, batch orders, Kanban (lean manufacturing), master planning, shop floor execution, production costing, and quality management.

## Key tables

Representative standard tables include `BOMTable`, `BOMVersion`, `BOM`, `RouteTable`, `RouteVersion`, `Route`, `RouteOpr`, `WrkCtrTable`, `ProdTable`, `ProdBOM`, `ProdRoute`, `ProdJournalTable`, `ProdJournalBOM`, `ProdJournalRoute`, `ReqPO`, and `ReqTrans`. Confirm exact usage and custom extensions in metadata.

## Data entities

Use standard entities for BOM headers, versions, and lines; routes and route operations; resources and resource groups; production orders; and planned orders where available. Extend or create entities only when the standard contract cannot meet the requirement.

## Forms

Representative areas include all production orders, BOM and route designers, resources, master planning workspaces, planned orders, the production floor execution interface, and production journals (picking list, route card, job card, report as finished).

## Batch jobs

Master planning runs, production order estimation and scheduling, automatic release and start, report-as-finished processing, cost calculation and ending, and journal posting should run through supported batch patterns, with batch groups that keep them from contending with finance close.

## Integrations

MES and shop floor systems, quality systems, PLM/CAD for BOM and route master data, IoT and machine telemetry, and warehouse execution are common dependencies. Define ownership of BOM and route master data, plus reconciliation, acknowledgement, retry, and duplicate handling, for each interface.

## Security roles

Use least-privilege duties for production planning, production supervision, machine operation, cost accounting, and master planning. Keep BOM and route maintenance, production order release, and cost ending as separate duties.

## Extension opportunities

Table and form extensions on production orders, BOMs, and routes; Chain of Command on estimation, scheduling, and report-as-finished; delegates and event handlers on production journal posting; custom production floor execution configurations; and Data Entity extensions.

## Common customization patterns

Prefer configuration of production parameters, coverage groups, scheduling settings, costing versions, and the production floor execution interface before custom code. Avoid replacing scheduling or costing engines, or writing directly to production or inventory transaction tables.
