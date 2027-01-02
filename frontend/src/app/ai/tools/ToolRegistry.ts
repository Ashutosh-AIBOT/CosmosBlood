import { createElement, type ComponentType } from 'react';
import {
  AGENT_TOOLS,
  getAgentToolDescriptor,
  type AgentToolDescriptor,
  type AgentToolId,
} from '../../../shared/contracts/agentTools.ts';
import type { AgentCliEntry, AgentMcpStatus } from '../CosmosAgentPanel.tsx';
import { BrowserTool } from './browser/BrowserTool.tsx';
import { FilesTool } from './files/FilesTool.tsx';
import { ReviewTool } from './review/ReviewTool.tsx';
import { FollowupsTool } from './followups/FollowupsTool.tsx';
import { TerminalTool } from './terminal/TerminalTool.tsx';
import { ContextTool } from './context/ContextTool.tsx';
import { SideChatTool } from './sidechat/SideChatTool.tsx';

export interface ToolRuntimeContext {
  mcpMode: 'view' | 'use';
  onToggleMcpMode: () => void;
  mcp: AgentMcpStatus | null;
  clis: AgentCliEntry[];
  worldEpoch: number;
  contextPercent: number;
  tokenEstimate: number;
  csrfToken?: string | null;
  threadId?: string | null;
  onOpenSettingsSection?: (section: 'ai-accounts' | 'mcp-servers') => void;
}

export type RegisteredToolComponent = ComponentType<ToolRuntimeContext>;

const TOOL_COMPONENTS: Record<AgentToolId, RegisteredToolComponent> = {
  browser: (ctx) => createElement(BrowserTool, { csrfToken: ctx.csrfToken }),
  files: (ctx) => createElement(FilesTool, { csrfToken: ctx.csrfToken }),
  review: (ctx) => createElement(ReviewTool, { csrfToken: ctx.csrfToken }),
  followups: (ctx) =>
    createElement(FollowupsTool, { csrfToken: ctx.csrfToken, threadId: ctx.threadId }),
  terminal: (ctx) => createElement(TerminalTool, { csrfToken: ctx.csrfToken }),
  context: (ctx) =>
    createElement(ContextTool, {
      mcpMode: ctx.mcpMode,
      onToggleMcpMode: ctx.onToggleMcpMode,
      mcp: ctx.mcp,
      clis: ctx.clis,
      worldEpoch: ctx.worldEpoch,
      contextPercent: ctx.contextPercent,
      tokenEstimate: ctx.tokenEstimate,
      onOpenSettingsSection: ctx.onOpenSettingsSection,
    }),
  sidechat: (ctx) =>
    createElement(SideChatTool, { csrfToken: ctx.csrfToken, threadId: ctx.threadId }),
};

export function listRegisteredTools(): readonly AgentToolDescriptor[] {
  return AGENT_TOOLS;
}

export function getRegisteredTool(id: AgentToolId): {
  descriptor: AgentToolDescriptor;
  Component: RegisteredToolComponent;
} {
  return {
    descriptor: getAgentToolDescriptor(id),
    Component: TOOL_COMPONENTS[id],
  };
}
