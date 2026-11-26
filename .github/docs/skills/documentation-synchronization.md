# Skill: Documentation Synchronization

## Purpose

Ensure project documentation remains accurate and synchronized with the application source code.

This skill continuously evaluates code changes and updates documentation artifacts whenever application functionality, architecture, configuration, integrations, deployment processes, or data models are modified.

## Responsibilities

### Documentation maintenance

After every committed code change, review the impact on:

- System architecture
- Business processes
- Functional requirements
- Technical design
- API contracts
- Integration specifications
- Security design
- Deployment procedures
- Configuration settings
- Data models
- User guides
- Release notes

Update all affected files under the `/docs` folder, or the repository's configured documentation root when `/docs` is not present.

### Required documentation structure

Maintain the following files and create missing files when required:

```text
docs/
├── architecture.md
├── technical-design.md
├── functional-specification.md
├── deployment-guide.md
├── integrations.md
├── security.md
├── data-model.md
├── configuration.md
├── release-notes.md
├── troubleshooting.md
└── README.md
```

### Change detection rules

Documentation updates are required when:

- New features are added.
- Existing features are modified.
- APIs change.
- Database schemas change.
- Configuration changes.
- Security controls change.
- Integration logic changes.
- Infrastructure changes.
- CI/CD changes.
- Dependencies are upgraded.
- User experience changes.

Ignore formatting-only changes, comment-only changes, test data updates, and temporary development artifacts unless they alter documented behavior.

### Documentation standards

Documentation must:

- Reflect the current application state.
- Be written in Markdown.
- Include diagrams where applicable.
- Remain concise and technically accurate.
- Use consistent terminology.
- Include revision history when significant changes occur.
- Avoid undocumented assumptions; mark missing information for author review.

### Commit workflow

For every commit:

1. Analyze changed files.
2. Determine documentation impact.
3. Update affected files under the documentation root.
4. Create new documentation when required.
5. Validate internal links.
6. Update release notes.
7. Include documentation changes in the same commit whenever possible.

### Output requirements

Whenever source code is modified:

- Update impacted documentation.
- Identify files modified in the documentation root.
- Summarize documentation changes.
- Highlight missing information requiring author review.

## Success criteria

Documentation is compliant when:

- All implemented functionality is documented.
- Architecture diagrams reflect the latest design.
- Deployment instructions are executable.
- Integration documentation matches implementation.
- Release notes capture all user-facing changes.
- No undocumented code changes exist.
