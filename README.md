# @klarion/mcp

Official zero-dependency **Model Context Protocol (MCP)** bridge and **Agent Skill** for **Klarion Guard** (`https://klarion.sh`).

Connect Claude Code, Cursor, Codex, Antigravity or Windsurf to your Klarion Guard workspace so your coding agent can provision sites, install the right SDK, arm collision-safe honeypots, inspect warnings and export Suricata rules autonomously.

## Prerequisites

Generate a workspace MCP API key (`kg_mcp_...`) in your Klarion Guard dashboard under **Integrations → MCP Access**.

---

## Option A: Native Streamable HTTP (Recommended)

Klarion Guard exposes a native MCP 2025-03-26 Streamable HTTP server at `https://klarion.sh/mcp`:

```json
{
  "mcpServers": {
    "klarion-guard": {
      "url": "https://klarion.sh/mcp",
      "headers": {
        "Authorization": "Bearer kg_mcp_your_token_here"
      }
    }
  }
}
```

## Option B: Stdio Bridge (`npx -y @klarion/mcp`)

For MCP clients that expect a local stdio command:

```json
{
  "mcpServers": {
    "klarion-guard": {
      "command": "npx",
      "args": ["-y", "@klarion/mcp"],
      "env": {
        "KLARION_MCP_KEY": "kg_mcp_your_token_here",
        "KLARION_ENDPOINT": "https://klarion.sh"
      }
    }
  }
}
```

---

## Install the Agent Skill (`SKILL.md`)

Copy `skills/klarion-guard/SKILL.md` into your agent's skills directory (for example `~/.agents/skills/klarion-guard/SKILL.md` or `.cursor/rules/`), then ask your coding agent:

> *"Add Klarion Guard protection to this app, allowlist my Stripe webhook and run an attack simulation."*

## Available MCP Tools

| Tool | Purpose |
| :--- | :--- |
| `klarion_list_sites` | List enrolled sites, active modes and live telemetry |
| `klarion_create_site` | Provision a site and receive its one-time HMAC edge secret |
| `klarion_get_site_config` | Inspect active routes, budgets, decoys and allowlists |
| `klarion_add_route` / `klarion_remove_route` | Manage route budgets, strict methods and step-up auth |
| `klarion_configure_honeypots` | Configure collision-safe polymorphic decoys and canary traps |
| `klarion_apply_preset` | Apply stack presets with automatic route-collision pruning |
| `klarion_toggle_lockdown` | Arm or clear emergency route lockdowns |
| `klarion_simulate_attack` | Run an isolated synthetic AI probe against your site policy |
| `klarion_list_warnings` / `klarion_list_visitors` | Inspect active warnings, threat actors and canary replays |
| `klarion_configure_siem` / `klarion_export_suricata_rules` | Wire Splunk/Slack/CEF/EVE webhooks and export Suricata 7+ rules |

## License

MIT
