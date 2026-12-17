# @klarion/mcp

MCP stdio bridge and coding-agent skill for [Klarion Guard](https://klarion.sh).

Lets Claude Code, Cursor, Codex and Antigravity manage sites, configure routes and honeypots, run simulated attacks and inspect warnings in your Klarion workspace.

## Setup

Create a workspace MCP token (`kg_mcp_...`) in the Klarion dashboard under **Integrations -> MCP Access**.

### Streamable HTTP

Klarion Guard serves MCP 2025-03-26 directly over HTTP at `https://klarion.sh/mcp`:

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

### Stdio Bridge

For clients that expect a local stdio process:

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

## Agent Skill

Copy `skills/klarion-guard/SKILL.md` into your agent's skills directory (for example `~/.agents/skills/klarion-guard/SKILL.md` or `.cursor/rules/`).

## Tools

- `klarion_list_sites` / `klarion_create_site` / `klarion_get_site_config`
- `klarion_add_route` / `klarion_remove_route` / `klarion_apply_preset`
- `klarion_configure_honeypots` / `klarion_toggle_lockdown`
- `klarion_simulate_attack` / `klarion_list_warnings` / `klarion_list_visitors`
- `klarion_configure_siem` / `klarion_export_suricata_rules`

## License

MIT
