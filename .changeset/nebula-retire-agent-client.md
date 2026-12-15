---
'@celestial-tui/nebula': minor
---

Remove the built-in MCP agent client. `Sub.agent`, `Cmd.sendToAgent` and the agent and transport types (`AgentEvent`, `AgentMessage`, `AgentSubConfig`, `McpServerInfo`, `McpToolInfo`, `RetryPolicy`, `TokenUsage`, `ToolCall`, `TransportConfig`) are gone, along with the stdio, SSE and WebSocket transports behind them.

The client spoke the 2024-11-05 MCP protocol over the old HTTP+SSE transport, and agent runtime tooling is out of scope for the preview packages (see ROADMAP and docs/preview-scope.md). Apps that talk to an agent should use their own client and feed its events in through `Sub.stream` or `Cmd.perform`.
