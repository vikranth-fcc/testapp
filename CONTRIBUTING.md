# Contributing

## Guidelines

This repository documents and implements Microsoft Dynamics 365 Finance & Operations solutions. Contributions must follow the project standards documented in the [engineering rules](.github/docs/standards/engineering.md) and the [documentation standard](.github/docs/standards/documentation.md).

## Standards

- Use extensions and Chain of Command; never use overlayering.
- Follow Microsoft X++ and Dynamics 365 Finance & Operations best practices.
- Use the SysOperation Framework for long-running processes.
- Prefer Data Entities and OData for supported integrations.
- Avoid direct SQL and respect the platform data access model.
- Include appropriate unit, integration, and regression tests.
- Submit changes through pull requests with design context, testing evidence, deployment considerations, and security impact.