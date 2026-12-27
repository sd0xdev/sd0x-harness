# Contributing

## Development

### Running Tests

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# Skill schema validation
npm run test:schema
```

### Project Structure

```
scripts/          # Runner scripts (JS + Bash)
  lib/utils.js    # Shared utilities
skills/           # Slash commands + workflow definitions (SKILL.md + YAML frontmatter)
agents/           # Specialized sub-agents
hooks/            # Git/review hooks
rules/            # Always-on rules
test/             # Tests (node --test)
```

### Releasing the plugin

A new `sd0x-dev-flow` version needs measured evidence first. Maintainers follow
[docs/release-standard.md](docs/release-standard.md). The agentctl mod releases separately.
