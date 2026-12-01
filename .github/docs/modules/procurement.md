# Procurement Module

## Processes

Purchase requisitions, sourcing, requests for quotation, vendor onboarding, purchase orders, confirmations, receipts, product receipt, invoice matching, returns, purchasing policies, and vendor performance.

## Key tables

Representative tables include `PurchTable`, `PurchLine`, `VendTable`, `VendTrans`, `ReqTable`, `ReqPO`, `InventTable`, `InventDim`, and workflow-related records. Validate the actual data model and extensions before implementation.

## Data entities

Use standard vendor, purchase requisition, purchase order, purchase order line, product receipt, invoice, and procurement catalog entities through DMF or OData where supported.

## Forms

Vendor details, procurement workspaces, purchase requisitions, purchase orders, requests for quotation, product receipts, invoice journals, and vendor collaboration pages.

## Batch jobs

Workflow processing, purchase agreement evaluation, confirmations, vendor invoice automation, matching, catalog publishing, and procurement cleanup.

## Integrations

Supplier portals, e-procurement, tax, catalog providers, warehouse receiving, banks, OCR/invoice automation, and reporting systems.

## Security roles

Separate requester, buyer, purchasing manager, receiver, invoice processor, vendor master, and approver responsibilities. Enforce purchasing policies and legal-entity access.

## Extension opportunities

Workflow events, purchasing policy extensions, vendor onboarding validation, form and table extensions, entity extensions, and Chain of Command on supported methods.

## Common customization patterns

Prefer purchasing policies, workflows, charges, matching configuration, vendor groups, and product setup. Do not bypass approval, matching, posting, or vendor validation through custom direct writes.

## In this repository

Earlier vendor request and RFQ objects are in the model ([data model](../data-model.md#14-earlier-objects-in-the-same-model)). They are not documented and have [security findings](../services/security.md#findings-in-earlier-model-objects).
