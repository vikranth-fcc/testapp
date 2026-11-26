# Inventory Module

## Processes

Product definition, released products, inventory dimensions, on-hand, reservations, costing, transfers, counting, quarantine, warehouse operations, replenishment, and inventory close.

## Key tables

Representative tables include `InventTable`, `InventDim`, `InventTrans`, `InventSum`, `WHSWorkTable`, `WHSWorkLine`, `InventJournalTable`, and `InventJournalTrans`. Confirm warehouse management activation and costing configuration.

## Data entities

Products, released products, inventory dimensions, on-hand inventory, transfer orders, inventory journals, warehouse work, locations, and counting entities should use standard contracts where available.

## Forms

Released products, on-hand inventory, inventory transactions, counting journals, transfer orders, warehouse workspaces, mobile device menus, and inventory close inquiries.

## Batch jobs

Master planning, inventory close, reservations, warehouse wave processing, cycle counting, cleanup, and periodic recalculation.

## Integrations

Warehouse management systems, scanners and mobile devices, carriers, e-commerce, manufacturing, sales, procurement, and reporting platforms.

## Security roles

Separate inventory manager, warehouse worker, receiving, picking, shipping, inventory accountant, planner, and product master responsibilities.

## Extension opportunities

Product and dimension validation, warehouse mobile flows, work creation policies, entity extensions, business events, and Chain of Command on extensible framework methods.

## Common customization patterns

Prefer item model groups, storage and tracking dimensions, warehouse directives, work templates, mobile menus, reservation hierarchy, and standard costing configuration before custom code.
