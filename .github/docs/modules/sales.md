# Sales Module

## Processes

Customer management, quotations, sales orders, pricing and discounts, credit management, reservations, picking, packing, shipment, invoicing, returns, commissions, and customer settlements.

## Key tables

Representative tables include `CustTable`, `SalesTable`, `SalesLine`, `CustTrans`, `InventTrans`, `InventDim`, and shipment and packing records. Confirm applicable warehouse, retail, and credit features.

## Data entities

Customers, contacts, products, sales quotations, sales orders, order lines, shipment confirmations, invoices, and returns should use supported Data Entities, OData, or business events.

## Forms

Customer details, sales quotations, sales orders, open orders, shipment and packing workspaces, invoice journals, credit management, and customer transaction inquiries.

## Batch jobs

Order imports, confirmation, reservation, release to warehouse, shipment processing, invoicing, credit management, and settlement.

## Integrations

CRM/Dataverse, e-commerce, marketplaces, payment services, tax, carriers, warehouse systems, and customer portals.

## Security roles

Separate sales order entry, pricing, credit, fulfillment, invoicing, customer master, and sales management duties with legal-entity restrictions.

## Extension opportunities

Pricing and validation extensions, workflow, entity extensions, business events, form extensions, and Chain of Command.

## Common customization patterns

Prefer trade agreements, sales agreements, credit limits, delivery modes, charges, workflows, reservation, and warehouse setup before replacing order logic.
