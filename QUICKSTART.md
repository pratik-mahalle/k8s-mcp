# Quick Start Guide

Get your Kubernetes MCP server running in 5 minutes!

## Prerequisites

Before you begin, ensure you have:

- ✅ Node.js 18.0.0 or higher
- ✅ kubectl installed and configured
- ✅ Access to a Kubernetes cluster
- ✅ Claude Desktop installed (for AI integration)

## Step 1: Install Dependencies (30 seconds)

```bash
cd /path/to/k8s-mcp
npm install
```

This installs:
- `@kubernetes/client-node` - Kubernetes client library
- `@modelcontextprotocol/sdk` - MCP protocol implementation
- `zod` - Schema validation
- TypeScript and development tools

## Step 2: Build the Project (30 seconds)

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

## Step 3: Test with MCP Inspector (1 minute)

The MCP Inspector is a great way to test your server before integrating with Claude.

```bash
npm run inspector
```

This opens a web interface (usually at `http://localhost:5173`).

### Try These Commands:

1. **k8s_list_contexts** - See all your Kubernetes contexts
   ```json
   {
     "format": "markdown"
   }
   ```

2. **k8s_list_pods** - List pods in the default namespace
   ```json
   {
     "namespace": "default",
     "format": "markdown"
   }
   ```

3. **k8s_get_cluster_info** - Get cluster information
   ```json
   {
     "format": "markdown"
   }
   ```

If these work, you're ready for the next step!

## Step 4: Integrate with Claude Desktop (2 minutes)

### Find Your Config File

**macOS:**
```bash
~/Library/Application Support/Claude/claude_desktop_config.json
```

**Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

**Linux:**
```bash
~/.config/Claude/claude_desktop_config.json
```

### Edit the Config

Open the file and add:

```json
{
  "mcpServers": {
    "kubernetes": {
      "command": "node",
      "args": ["/absolute/path/to/k8s-mcp/dist/index.js"]
    }
  }
}
```

**Important:** Replace `/absolute/path/to/k8s-mcp` with the actual path!

To get the absolute path:
```bash
pwd
# Use this output in your config
```

### Restart Claude Desktop

Quit Claude Desktop completely and restart it.

## Step 5: Test with Claude (1 minute)

Open a new conversation in Claude Desktop and try:

```
What Kubernetes contexts do I have?
```

Claude should list your contexts using the MCP server!

### More Test Queries:

```
List all pods in the default namespace
```

```
Show me cluster information
```

```
List all namespaces
```

```
What's the status of deployment my-app?
```

## Verification Checklist

- [ ] `npm install` completed without errors
- [ ] `npm run build` completed successfully
- [ ] MCP Inspector shows your tools
- [ ] Claude Desktop config is updated with correct path
- [ ] Claude Desktop is restarted
- [ ] Claude can list your Kubernetes contexts

## Common Issues & Solutions

### Issue: "Failed to load kubeconfig"

**Solution:**
```bash
# Verify kubectl is working
kubectl get nodes

# Check kubeconfig exists
ls ~/.kube/config

# If missing, configure kubectl first
```

### Issue: Claude doesn't see the MCP server

**Solutions:**
1. Check the path in `claude_desktop_config.json` is absolute (not relative)
2. Verify the path exists: `ls /absolute/path/to/k8s-mcp/dist/index.js`
3. Make sure you fully quit and restarted Claude Desktop
4. Check Claude's logs for errors (View → Developer → Developer Tools)

### Issue: "node: command not found"

**Solution:**
```bash
# Check Node.js is installed
node --version

# Should show v18.0.0 or higher
# If not, install from https://nodejs.org/
```

### Issue: Permission errors when accessing cluster

**Solution:**
```bash
# Verify you have cluster access
kubectl auth can-i get pods --all-namespaces

# Should return "yes"
# If not, check your RBAC permissions
```

### Issue: TypeScript compilation errors

**Solution:**
```bash
# Clean and rebuild
rm -rf dist/ node_modules/
npm install
npm run build
```

## Advanced Configuration

### Using a Specific Kubeconfig

Create a `.env` file:

```bash
KUBECONFIG=/path/to/custom/kubeconfig
```

### Setting Default Namespace

In `.env`:

```bash
K8S_NAMESPACE=my-namespace
```

### Changing Default Output Format

In `.env`:

```bash
OUTPUT_FORMAT=json
```

## Next Steps

Now that your server is running:

1. **Read the Full Documentation**: See [README.md](./README.md) for all 20 tools
2. **Explore Use Cases**: Try different queries with Claude
3. **Multi-Cluster Setup**: Switch between contexts with `k8s_set_context`
4. **Debugging**: Use `k8s_get_events` and `k8s_get_pod_logs` for troubleshooting

## Example Workflow

Here's a typical debugging workflow with Claude:

```
You: "Switch to the production context"
Claude: [Switches context]

You: "Show me all failing pods"
Claude: [Lists pods with issues]

You: "Get logs from pod xyz-12345"
Claude: [Shows recent logs]

You: "What events happened in the last hour?"
Claude: [Shows cluster events]

You: "Restart the api deployment"
Claude: [Restarts deployment and confirms]
```

## Development Mode

For active development:

```bash
# Terminal 1: Watch for changes
npm run watch

# Terminal 2: Test with inspector
npm run inspector
```

The watcher will recompile on file changes, but you'll need to restart the inspector to see updates.

## Getting Help

- **Check the README**: [README.md](./README.md) has detailed tool documentation
- **Review Implementation**: [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for technical details
- **Project Overview**: [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) for architecture

## Success!

If you've made it here, your Kubernetes MCP server is running! Start exploring what you can do with natural language Kubernetes management through Claude.

Happy clustering! 🚀
