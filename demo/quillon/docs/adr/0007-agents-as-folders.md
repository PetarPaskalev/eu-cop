# ADR-0007: Agents as folders

- Status: accepted (2024-09-16)

## Decision

Each agent lives in `agents/<name>/` with `agent.yaml` (manifest), `prompts/`, `tools/` (JSON schemas),
`policies/` (YAML, reviewed by the owning team) and `evals/`. Services load agents from `/srv/agents`
(baked into every image by the base Dockerfile). Policies are data, not code: a policy change is a PR
reviewed by the owning team, without a service deploy.

## Consequences

- Agent behaviour is visible in one folder, but enforcement happens in the calling service.
- Flags in `infra/flags` can override policy switches at runtime.
