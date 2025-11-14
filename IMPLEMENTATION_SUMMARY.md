# Implementation Summary

Technical overview of the Kubernetes MCP Server implementation.

## Architecture Overview

The Kubernetes MCP Server is built with a layered architecture that separates concerns and promotes maintainability:

```
┌─────────────────────────────────────────┐
│         Claude Desktop / AI             │
│         (MCP Client)                    │
└──────────────┬──────────────────────────┘
               │ MCP Protocol (stdio)
┌──────────────▼──────────────────────────┐
│          MCP Server (index.ts)          │
│  - Request routing                      │
│  - Schema validation (Zod)              │
│  - Error handling                       │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│         Tool Handlers                   │
│  - context-tools.ts                     │
│  - namespace-tools.ts                   │
│  - pod-tools.ts                         │
│  - deployment-tools.ts                  │
│  - service-tools.ts                     │
│  - node-tools.ts                        │
│  - event-tools.ts                       │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      Kubernetes Client Wrapper          │
│         (k8s-client.ts)                 │
│  - API abstraction                      │
│  - Error translation                    │
│  - Context management                   │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│     @kubernetes/client-node             │
│     (Official Kubernetes Client)        │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      Kubernetes API Server              │
└─────────────────────────────────────────┘
```

## Core Components

### 1. MCP Server (src/index.ts)

The main entry point that implements the MCP protocol.

**Responsibilities:**
- Initialize MCP server with stdio transport
- Register 20 Kubernetes tools
- Route incoming requests to appropriate handlers
- Validate input using Zod schemas
- Format and return responses
- Handle errors gracefully

**Key Features:**
- Uses `@modelcontextprotocol/sdk` for MCP protocol
- StdioServerTransport for communication with Claude
- Comprehensive error handling with suggestions
- Type-safe request/response handling

**Code Structure:**
```typescript
class KubernetesMCPServer {
  private server: Server;
  private k8sClient: K8sClient;

  constructor() {
    // Initialize MCP server and K8s client
  }

  private setupHandlers() {
    // Register tool list handler
    // Register tool call handler with routing
  }

  async run() {
    // Connect to stdio transport
  }
}
```

### 2. Kubernetes Client Wrapper (src/k8s-client.ts)

Abstracts Kubernetes API operations and provides a clean interface.

**Responsibilities:**
- Initialize kubeconfig
- Manage API clients (CoreV1, AppsV1, EventsV1)
- Context switching
- Resource CRUD operations
- Error translation and enrichment

**Key Methods:**

**Context Management:**
- `listContexts()` - Get all contexts with current flag
- `setContext(name)` - Switch to different context
- `getCurrentContext()` - Get active context
- `getClusterInfo()` - Retrieve cluster metadata

**Resource Operations:**
- Namespaces: `listNamespaces()`, `createNamespace(name)`
- Pods: `listPods()`, `getPod()`, `getPodLogs()`, `deletePod()`
- Deployments: `listDeployments()`, `getDeployment()`, `scaleDeployment()`, `restartDeployment()`, `rollbackDeployment()`
- Services: `listServices()`, `getService()`
- Nodes: `listNodes()`, `getNode()`
- Events: `getEvents()`

**Error Handling:**
- Translates Kubernetes API errors to user-friendly messages
- Provides actionable suggestions
- Handles common scenarios (401, 403, 404, 409)

### 3. Type System (src/types.ts)

Comprehensive type definitions using TypeScript and Zod.

**Components:**

**Zod Schemas:**
- Input validation for all 20 tools
- Type inference for TypeScript
- Default values and constraints
- Descriptive error messages

**TypeScript Interfaces:**
- `K8sContext` - Context information
- `K8sClusterInfo` - Cluster metadata
- `K8sError` - Enhanced error type with suggestions

**Example Schema:**
```typescript
export const ScaleDeploymentArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the deployment'),
  namespace: NamespaceSchema.describe('Namespace'),
  replicas: z.number().int().min(0).describe('Desired replicas'),
});
```

### 4. Tool Handlers (src/tools/)

Organized into domain-specific modules for maintainability.

**Module Structure:**

**context-tools.ts** (3 tools)
- `listContexts()` - List all kubeconfig contexts
- `setContext()` - Switch active context
- `getClusterInfo()` - Get cluster information

**namespace-tools.ts** (2 tools)
- `listNamespaces()` - List all namespaces
- `createNamespace()` - Create new namespace

**pod-tools.ts** (4 tools)
- `listPods()` - List pods with filtering
- `getPod()` - Get pod details
- `getPodLogs()` - Retrieve container logs
- `deletePod()` - Delete a pod

**deployment-tools.ts** (5 tools)
- `listDeployments()` - List deployments
- `getDeployment()` - Get deployment details
- `scaleDeployment()` - Scale replicas
- `restartDeployment()` - Rolling restart
- `rollbackDeployment()` - Rollback to previous revision

**service-tools.ts** (2 tools)
- `listServices()` - List services
- `getService()` - Get service details

**node-tools.ts** (2 tools)
- `listNodes()` - List cluster nodes
- `getNode()` - Get node details

**event-tools.ts** (2 tools)
- `getEvents()` - Get cluster events
- `getResourceStatus()` - Check resource health

### 5. Formatters (src/tools/formatters.ts)

Converts Kubernetes resources to human-readable formats.

**Supported Formats:**
- **JSON**: Raw Kubernetes objects for parsing
- **Markdown**: Formatted tables and sections for readability

**Formatter Functions:**
- `formatContexts()` - Table of available contexts
- `formatClusterInfo()` - Cluster metadata
- `formatNamespaces()` - Namespace list with status
- `formatPods()` - Pod table with status, restarts, age
- `formatPod()` - Detailed pod information
- `formatDeployments()` - Deployment status table
- `formatDeployment()` - Detailed deployment info
- `formatServices()` - Service table with IPs and ports
- `formatService()` - Detailed service information
- `formatNodes()` - Node status table
- `formatNode()` - Detailed node information
- `formatEvents()` - Event timeline

**Utilities:**
- `formatAge()` - Convert timestamp to human-readable age (5m, 2h, 3d)

## Data Flow

### Example: Listing Pods

1. **Claude sends request:**
   ```json
   {
     "method": "tools/call",
     "params": {
       "name": "k8s_list_pods",
       "arguments": {
         "namespace": "production",
         "format": "markdown"
       }
     }
   }
   ```

2. **MCP Server receives and validates:**
   - Routes to `listPods` handler
   - Validates with `ListPodsArgsSchema`
   - Extracts validated arguments

3. **Tool handler processes:**
   - Calls `k8sClient.listPods("production")`
   - Receives array of pod objects
   - Calls `formatPods(pods, "markdown")`

4. **K8s client interacts with API:**
   - Uses `coreV1Api.listNamespacedPod()`
   - Handles API errors
   - Returns pod array

5. **Formatter generates output:**
   - Creates markdown table
   - Includes: name, status, ready, restarts, age, node
   - Returns formatted string

6. **Response sent to Claude:**
   ```json
   {
     "content": [{
       "type": "text",
       "text": "# Pods\n\n| Name | Status | Ready | ..."
     }]
   }
   ```

## Error Handling Strategy

### Layered Error Handling

**Layer 1: Kubernetes API Errors**
- Caught by `K8sClient`
- Translated to `K8sError` with suggestions
- HTTP status codes mapped to user messages

**Layer 2: Validation Errors**
- Caught by Zod schema validation
- Descriptive error messages
- Prevents invalid requests

**Layer 3: MCP Protocol Errors**
- Caught by MCP server
- Formatted as MCP error responses
- Includes suggestions when available

### Error Enhancement

```typescript
private handleK8sError(error: unknown, context: string): K8sError {
  // Extract status code
  const statusCode = error.response?.statusCode;

  // Map to user-friendly error
  switch (statusCode) {
    case 401:
      return new K8sError(
        `${context}: Authentication failed`,
        'AUTH_ERROR',
        ['Check your kubeconfig credentials', ...]
      );
    // ... other cases
  }
}
```

## Security Considerations

### Authentication & Authorization

**No Credential Storage:**
- Uses existing kubeconfig credentials
- No passwords or tokens stored by MCP server
- Relies on kubectl authentication

**RBAC Respect:**
- All operations respect Kubernetes RBAC
- Permission errors reported clearly
- Suggestions to contact administrators

**Audit Trail:**
- Operations logged to stderr
- Kubernetes API server maintains audit logs
- No sensitive data in MCP responses

### Input Validation

**Zod Schema Validation:**
- All inputs validated before processing
- Type checking prevents injection attacks
- Constraints on string lengths and numeric ranges

**No Shell Execution:**
- Direct API calls only
- No kubectl subprocess spawning
- No shell command construction

## Performance Optimizations

### Efficient API Usage

**Selective Field Fetching:**
- Uses Kubernetes field selectors
- Reduces network transfer
- Faster response times

**Label Selectors:**
- Server-side filtering
- Reduces data processing
- Improves query performance

**Pagination Support:**
- Limit parameters for large result sets
- Prevents memory issues
- Faster initial responses

### Context Switching

**Lazy API Client Creation:**
- Clients recreated only on context switch
- Maintains connection pools
- Reduces overhead

## Testing Strategy

### Manual Testing with Inspector

```bash
npm run inspector
```

**Test Coverage:**
- All 20 tools accessible
- Input validation testing
- Error scenario testing
- Format option testing (JSON/Markdown)

### Integration Testing

**Prerequisites:**
- Access to Kubernetes cluster
- Valid kubeconfig
- Test namespace with resources

**Test Scenarios:**
1. Context listing and switching
2. Resource CRUD operations
3. Error handling (missing resources, permissions)
4. Filtering and pagination
5. Log retrieval
6. Deployment scaling and restarts

## Deployment Patterns

### Claude Desktop Integration

**Config Location:**
- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`
- Linux: `~/.config/Claude/claude_desktop_config.json`

**Configuration:**
```json
{
  "mcpServers": {
    "kubernetes": {
      "command": "node",
      "args": ["/path/to/dist/index.js"]
    }
  }
}
```

### Environment Configuration

**Optional .env:**
```bash
K8S_CONTEXT=production
K8S_NAMESPACE=default
OUTPUT_FORMAT=markdown
LOG_LEVEL=info
```

## Extension Points

### Adding New Tools

1. **Define Schema** in `types.ts`:
   ```typescript
   export const NewToolArgsSchema = z.object({ ... });
   ```

2. **Implement Handler** in appropriate `tools/*.ts`:
   ```typescript
   export async function newTool(client, args) { ... }
   ```

3. **Register Tool** in `index.ts`:
   ```typescript
   {
     name: 'k8s_new_tool',
     description: '...',
     inputSchema: { ... }
   }
   ```

4. **Add Case** in request handler:
   ```typescript
   case 'k8s_new_tool':
     result = await newTool(client, schema.parse(args));
     break;
   ```

### Adding New Resource Types

1. **Extend K8sClient** with new API methods
2. **Create formatter** for the resource
3. **Implement tool handlers** (list, get, etc.)
4. **Register tools** in MCP server

### Custom Output Formats

Add new format types to `OutputFormatSchema` and implement formatters:

```typescript
export const OutputFormatSchema = z.enum([
  'json',
  'markdown',
  'yaml'  // New format
]);
```

## Dependencies

### Production Dependencies

- `@kubernetes/client-node@^0.20.0` - Official Kubernetes client
- `@modelcontextprotocol/sdk@^0.5.0` - MCP protocol implementation
- `zod@^3.22.4` - Schema validation and type inference

### Development Dependencies

- `typescript@^5.3.3` - TypeScript compiler
- `@types/node@^20.11.0` - Node.js type definitions

## Build System

### TypeScript Configuration

**Target:** ES2022 for modern JavaScript features
**Module:** ES2022 for native ESM support
**Strict Mode:** Full strict type checking
**Source Maps:** Enabled for debugging

### Build Process

```bash
# Development build
npm run build

# Watch mode
npm run watch

# Clean build
rm -rf dist/ && npm run build
```

## Logging & Debugging

### Console Logging

**stdout:** Reserved for MCP protocol communication
**stderr:** Used for logging and debugging

**Log Locations:**
- Server startup: stderr
- Errors: stderr with stack traces
- K8s API calls: Not logged (security)

### Debugging Tips

1. **Check MCP Inspector** - Visual tool testing
2. **Review Claude Logs** - Developer tools in Claude Desktop
3. **Test with kubectl** - Verify cluster access
4. **Check kubeconfig** - Ensure valid credentials

## Future Enhancements

### Potential Additions

- ConfigMap and Secret management
- StatefulSet and DaemonSet support
- Job and CronJob operations
- Persistent Volume management
- Custom Resource Definitions (CRDs)
- Helm chart deployment
- Resource usage metrics
- Pod exec capability (with limitations)

### Performance Improvements

- Response caching for list operations
- Batch operations
- WebSocket transport option
- Parallel resource fetching

### Enhanced Features

- Resource templates
- Multi-cluster operations
- GitOps integration
- Policy enforcement
- Resource recommendations

## Conclusion

The Kubernetes MCP Server provides a robust, type-safe, and user-friendly interface for Kubernetes cluster management through AI assistants. Its layered architecture, comprehensive error handling, and extensible design make it suitable for production use while remaining easy to maintain and extend.
