# Project Overview: Kubernetes MCP Server

## What is This?

The Kubernetes MCP Server is a bridge between AI assistants (like Claude) and Kubernetes clusters. It allows you to manage your Kubernetes infrastructure using natural language conversations.

Instead of remembering complex kubectl commands, you can simply ask:
- "Show me all failing pods in production"
- "Scale my-app to 10 replicas"
- "What's the status of deployment xyz?"

## The Problem It Solves

### Before (Traditional Kubernetes Management)

```bash
# Check which context you're using
kubectl config current-context

# Switch contexts
kubectl config use-context production

# List pods with complex filtering
kubectl get pods -n production --field-selector=status.phase!=Running

# Get logs with specific options
kubectl logs my-pod-abc123 --tail=100 --timestamps

# Scale a deployment
kubectl scale deployment my-app --replicas=5

# Check deployment status
kubectl get deployment my-app -o wide
kubectl rollout status deployment/my-app
```

**Challenges:**
- Complex command syntax
- Hard to remember all options
- Context switching is manual
- Multiple commands for complete information
- Difficult to correlate information across resources

### After (With MCP Server + Claude)

```
You: "Switch to production and show me all failing pods"
Claude: [Switches context and lists problematic pods]

You: "Get the last 100 lines of logs from my-pod-abc123"
Claude: [Shows logs with timestamps]

You: "Scale my-app to 5 replicas and tell me when it's done"
Claude: [Scales deployment and confirms status]

You: "What's wrong with the api deployment?"
Claude: [Analyzes deployment, events, and pod status]
```

**Benefits:**
- Natural language interface
- Contextual understanding
- Single query for complex operations
- AI-assisted troubleshooting
- No need to remember syntax

## How It Works

### The MCP Protocol

**Model Context Protocol (MCP)** is an open standard for connecting AI assistants to external tools and data sources.

```
┌──────────────┐         MCP Protocol          ┌──────────────┐
│              │◄────────(JSON-RPC)────────────►│              │
│    Claude    │                                │  K8s MCP     │
│   Desktop    │  "List pods in production"    │   Server     │
│              │───────────────────────────────►│              │
│              │                                │      │       │
│              │  ┌──────────────────────────┐  │      ▼       │
│              │  │ # Pods                   │  │  Kubernetes  │
│              │◄─│ | Name | Status | ...    │◄─│     API      │
│              │  └──────────────────────────┘  │              │
└──────────────┘                                └──────────────┘
```

### Architecture Layers

**1. User Interface (Claude Desktop)**
- Natural language input
- Formatted output display
- Conversation context

**2. MCP Server (This Project)**
- Tool registration and discovery
- Request routing
- Input validation
- Output formatting

**3. Kubernetes Client**
- API communication
- Authentication
- Resource operations

**4. Kubernetes Cluster**
- Actual infrastructure
- Resource state
- RBAC enforcement

## Key Components

### 1. Tools (20 Total)

The server exposes 20 "tools" that Claude can use:

**Cluster Management:**
- List contexts
- Switch contexts
- Get cluster info

**Resource Inspection:**
- List/get pods, deployments, services, nodes, namespaces
- Filter by labels and fields
- View detailed information

**Operations:**
- Scale deployments
- Restart deployments
- Delete pods
- Create namespaces

**Troubleshooting:**
- Get pod logs
- View events
- Check resource status

### 2. Communication Protocol

**Transport:** stdio (standard input/output)
- Server reads from stdin
- Server writes to stdout
- Errors logged to stderr

**Message Format:** JSON-RPC
- Structured request/response
- Type-safe schemas
- Error handling

### 3. Authentication

**No New Credentials:**
- Uses existing kubeconfig
- Respects RBAC permissions
- No credential storage

**Security:**
- All operations audited by Kubernetes
- No shell command execution
- Input validation prevents injection

## User Experience

### Typical Workflow

**1. Initial Setup (One-time)**
```bash
npm install
npm run build
# Edit Claude config
# Restart Claude Desktop
```

**2. Daily Usage**
```
Open Claude Desktop
↓
Start conversation
↓
Ask Kubernetes questions
↓
Get formatted responses
↓
Perform operations
```

### Example Interactions

**Debugging a Failing Pod:**
```
You: "Why is pod api-worker-xyz failing?"

Claude: "Let me check..."
[Uses k8s_get_pod to inspect status]
[Uses k8s_get_events to see related events]
[Uses k8s_get_pod_logs to check logs]

Claude: "The pod is in CrashLoopBackOff. Recent events show:
- Image pull failed initially
- Container is now crashing with exit code 1
- Last log shows: 'Database connection refused'

The pod can't connect to the database. Check:
1. Database service is running
2. Connection credentials are correct
3. Network policies allow the connection"
```

**Scaling for Traffic:**
```
You: "We're expecting high traffic. Scale the api deployment to 10 replicas."

Claude: [Uses k8s_scale_deployment]
"Deployment 'api' scaled to 10 replicas. Current status: 8/10 replicas ready.
The rollout is in progress."

[A minute later]
You: "What's the status now?"

Claude: [Uses k8s_get_deployment]
"All 10 replicas are now ready and available. The deployment is healthy."
```

**Multi-Cluster Management:**
```
You: "Compare the api deployment between staging and production"

Claude:
[Uses k8s_set_context for staging]
[Uses k8s_get_deployment for api]
[Uses k8s_set_context for production]
[Uses k8s_get_deployment for api]

"Here's the comparison:

Staging:
- Replicas: 2/2
- Image: api:v1.2.3-rc1
- Environment: staging

Production:
- Replicas: 5/5
- Image: api:v1.2.2
- Environment: production

Production is one version behind staging."
```

## Technical Highlights

### Type Safety

**Full TypeScript:**
- Compile-time type checking
- IDE autocomplete
- Refactoring safety

**Zod Validation:**
- Runtime schema validation
- Type inference
- Descriptive errors

### Error Handling

**User-Friendly Messages:**
```typescript
throw new K8sError(
  'Pod "xyz" not found',
  'NOT_FOUND',
  [
    'Check the pod name spelling',
    'Verify you\'re in the correct namespace',
    'List pods with k8s_list_pods'
  ]
);
```

**Actionable Suggestions:**
- Common fix suggestions
- Related commands to try
- Links to relevant resources

### Flexible Output

**Markdown (Default):**
- Tables for lists
- Sections for details
- Easy to read in chat

**JSON:**
- Structured data
- Programmatic parsing
- Complete information

## Use Cases

### 1. Daily Operations

**DevOps Engineers:**
- Quick status checks
- Deployment updates
- Log investigation
- Resource scaling

**Example:** "Check production, show me any unhealthy deployments"

### 2. Incident Response

**SRE Teams:**
- Rapid troubleshooting
- Event correlation
- Log analysis
- Quick remediation

**Example:** "What happened in the last 30 minutes in the payments namespace?"

### 3. Multi-Cluster Management

**Platform Teams:**
- Context switching
- Cross-cluster comparison
- Configuration verification

**Example:** "Compare resource usage across all three clusters"

### 4. Learning & Documentation

**New Team Members:**
- Natural language queries
- Guided exploration
- Understanding cluster state

**Example:** "Explain the current state of the auth service"

### 5. Automation Assistance

**Infrastructure Teams:**
- Pre-deployment checks
- Post-deployment verification
- Rollback decisions

**Example:** "Verify all deployments in production are healthy before I deploy"

## Comparison with Alternatives

### vs. kubectl

**kubectl:**
- ✅ Direct control
- ✅ Scriptable
- ❌ Complex syntax
- ❌ Manual correlation
- ❌ No context understanding

**MCP Server + Claude:**
- ✅ Natural language
- ✅ Contextual understanding
- ✅ Automatic correlation
- ❌ Requires Claude Desktop
- ❌ Not for scripts

### vs. Kubernetes Dashboard

**Dashboard:**
- ✅ Visual interface
- ✅ Real-time updates
- ❌ Limited operations
- ❌ No natural language
- ❌ Separate UI

**MCP Server + Claude:**
- ✅ Conversational
- ✅ Comprehensive operations
- ✅ Integrated with AI
- ❌ Text-based only
- ❌ No visual charts

### vs. kubectl plugins (like k9s)

**Plugins:**
- ✅ Enhanced CLI
- ✅ Better UX than kubectl
- ❌ Still command-based
- ❌ Learning curve

**MCP Server + Claude:**
- ✅ No commands to learn
- ✅ Guided assistance
- ✅ Explanations included
- ❌ Network required

## Limitations

### Current Limitations

**1. Read-Heavy Operations**
- Most tools are read-only
- Limited write operations (scale, restart, delete)
- No resource creation from YAML

**2. Resource Coverage**
- Covers common resources (pods, deployments, services, nodes)
- Missing: ConfigMaps, Secrets, StatefulSets, DaemonSets

**3. Real-time Streaming**
- Log streaming limited in MCP protocol
- No real-time pod status updates
- Event watching not supported

**4. Multi-Cluster Operations**
- Sequential context switching
- No parallel multi-cluster queries
- Manual context management

### Design Trade-offs

**Simplicity vs. Power:**
- Focused on common use cases
- Avoids complex edge cases
- Easier to maintain and understand

**Safety vs. Flexibility:**
- Limited destructive operations
- Explicit confirmations
- RBAC enforcement

**Readability vs. Completeness:**
- Formatted output over raw data
- Summary views over exhaustive details
- Human-friendly over machine-friendly

## Future Vision

### Short-term Enhancements

- ConfigMap and Secret management
- StatefulSet and DaemonSet support
- Resource creation from templates
- Enhanced filtering and search

### Long-term Possibilities

- Multi-cluster parallel operations
- Resource usage metrics and graphs
- Automatic remediation suggestions
- Integration with CI/CD pipelines
- Policy enforcement and compliance checks
- Cost optimization recommendations
- Security vulnerability scanning

### Community Extensions

- Custom resource type support
- Operator integration
- Helm chart management
- GitOps workflow integration
- Backup and restore operations

## Getting Started

Ready to try it? See our guides:

1. **Quick Start**: [QUICKSTART.md](./QUICKSTART.md) - Get running in 5 minutes
2. **Full Documentation**: [README.md](./README.md) - Complete tool reference
3. **Implementation Details**: [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) - Technical deep-dive

## Philosophy

This project believes that:

**1. Infrastructure should be accessible**
- Natural language lowers barriers
- AI assistance democratizes Kubernetes
- Fewer commands to memorize

**2. Context matters**
- Clusters are complex
- AI can correlate information
- Conversations maintain context

**3. Safety first**
- RBAC enforcement
- Limited destructive operations
- Audit trail maintained

**4. Simplicity wins**
- Focus on common use cases
- Clear error messages
- Straightforward architecture

## Conclusion

The Kubernetes MCP Server transforms Kubernetes management from a command-line chore into a natural conversation. By leveraging the Model Context Protocol and AI capabilities of Claude, it makes cluster operations more accessible, efficient, and intuitive.

Whether you're a seasoned DevOps engineer looking to save time, or a developer trying to understand your cluster, this tool provides a new way to interact with Kubernetes that feels natural and powerful.

---

**Ready to get started?** Jump to the [QUICKSTART.md](./QUICKSTART.md) guide!
