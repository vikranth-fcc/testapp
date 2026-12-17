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

## Finance Agent

The [catalogued query](../finance-agent/tool-contracts.md#runfinancialquery-vendor-ledger-datasets-and-the-not-due-filter) lists sales orders created in a period (`SD.SalesOrders`, from `SalesTable` and `SalesLine`; deployed to DEV 2026-12-09). Deployed to DEV 2026-12-10: all orders without a start date, and the posted invoices of one customer (`AR.CustomerInvoices`, receivables role). Read only, per company, with the role `FCC_FinSalesReader`.

Deployed to DEV 2026-12-16: the [sales analysis dataset](../finance-agent/tool-contracts.md#runfinancialquery-sales-analysis-dataset) reports posted sales order and project revenue, cost, gross profit, items and customers, with its own role `FCC_FinSalesAnalysisReader`.

## Security roles

Separate sales order entry, pricing, credit, fulfillment, invoicing, customer master, and sales management duties with legal-entity restrictions.

## Extension opportunities

Pricing and validation extensions, workflow, entity extensions, business events, form extensions, and Chain of Command.

## Common customization patterns

Prefer trade agreements, sales agreements, credit limits, delivery modes, charges, workflows, reservation, and warehouse setup before replacing order logic.
