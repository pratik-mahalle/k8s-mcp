#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';

import { K8sClient } from './k8s-client.js';
import { K8sError } from './types.js';

// Import all schemas
import * as schemas from './types.js';

// Import tool handlers
import { listContexts, setContext, getClusterInfo } from './tools/context-tools.js';
import { listNamespaces, createNamespace } from './tools/namespace-tools.js';
import { listPods, getPod, getPodLogs, deletePod } from './tools/pod-tools.js';
import {
  listDeployments,
  getDeployment,
  scaleDeployment,
  restartDeployment,
  rollbackDeployment,
} from './tools/deployment-tools.js';
import { listServices, getService } from './tools/service-tools.js';
import { listNodes, getNode } from './tools/node-tools.js';
import { getEvents, getResourceStatus } from './tools/event-tools.js';

// Tool definitions
const TOOLS: Tool[] = [
  // Context and cluster management
  {
    name: 'k8s_list_contexts',
    description:
      'List all available Kubernetes contexts from kubeconfig. Shows which context is currently active.',
    inputSchema: {
      type: 'object',
      properties: {
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_set_context',
    description:
      'Switch to a different Kubernetes context. All subsequent operations will use this context.',
    inputSchema: {
      type: 'object',
      properties: {
        contextName: {
          type: 'string',
          description: 'Name of the context to switch to',
        },
      },
      required: ['contextName'],
    },
  },
  {
    name: 'k8s_get_cluster_info',
    description:
      'Get information about the current Kubernetes cluster including version, platform, and API server details.',
    inputSchema: {
      type: 'object',
      properties: {
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },

  // Namespace management
  {
    name: 'k8s_list_namespaces',
    description: 'List all namespaces in the cluster.',
    inputSchema: {
      type: 'object',
      properties: {
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_create_namespace',
    description: 'Create a new namespace in the cluster.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the namespace to create',
        },
      },
      required: ['name'],
    },
  },

  // Pod management
  {
    name: 'k8s_list_pods',
    description:
      'List pods in a namespace. Supports filtering by labels and field selectors.',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to list pods from (default: "default")',
        },
        labelSelector: {
          type: 'string',
          description: 'Label selector to filter pods (e.g., "app=nginx")',
        },
        fieldSelector: {
          type: 'string',
          description: 'Field selector to filter pods (e.g., "status.phase=Running")',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_get_pod',
    description: 'Get detailed information about a specific pod.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the pod',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the pod (default: "default")',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'k8s_get_pod_logs',
    description:
      'Get logs from a pod. Supports tail, timestamps, and container selection for multi-container pods.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the pod',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the pod (default: "default")',
        },
        container: {
          type: 'string',
          description: 'Container name (required for multi-container pods)',
        },
        tailLines: {
          type: 'number',
          description: 'Number of lines to tail from the end of logs',
        },
        follow: {
          type: 'boolean',
          default: false,
          description: 'Stream logs continuously (not fully supported in MCP)',
        },
        timestamps: {
          type: 'boolean',
          default: false,
          description: 'Include timestamps in log output',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'k8s_delete_pod',
    description: 'Delete a pod from the cluster.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the pod to delete',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the pod (default: "default")',
        },
        gracePeriodSeconds: {
          type: 'number',
          description: 'Grace period in seconds before force deletion',
        },
      },
      required: ['name'],
    },
  },

  // Deployment management
  {
    name: 'k8s_list_deployments',
    description: 'List deployments in a namespace. Supports filtering by labels.',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to list deployments from (default: "default")',
        },
        labelSelector: {
          type: 'string',
          description: 'Label selector to filter deployments',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_get_deployment',
    description: 'Get detailed information about a specific deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the deployment',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the deployment (default: "default")',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'k8s_scale_deployment',
    description: 'Scale a deployment to a specific number of replicas.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the deployment to scale',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the deployment (default: "default")',
        },
        replicas: {
          type: 'number',
          description: 'Desired number of replicas',
          minimum: 0,
        },
      },
      required: ['name', 'replicas'],
    },
  },
  {
    name: 'k8s_restart_deployment',
    description:
      'Restart a deployment by updating its pod template annotation. Triggers a rolling restart.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the deployment to restart',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the deployment (default: "default")',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'k8s_rollback_deployment',
    description: 'Rollback a deployment to a previous revision.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the deployment to rollback',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the deployment (default: "default")',
        },
        toRevision: {
          type: 'number',
          description: 'Specific revision to rollback to (defaults to previous)',
        },
      },
      required: ['name'],
    },
  },

  // Service management
  {
    name: 'k8s_list_services',
    description: 'List services in a namespace. Supports filtering by labels.',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to list services from (default: "default")',
        },
        labelSelector: {
          type: 'string',
          description: 'Label selector to filter services',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_get_service',
    description: 'Get detailed information about a specific service.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the service',
        },
        namespace: {
          type: 'string',
          description: 'Namespace of the service (default: "default")',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
      required: ['name'],
    },
  },

  // Node management
  {
    name: 'k8s_list_nodes',
    description: 'List all nodes in the cluster. Supports filtering by labels.',
    inputSchema: {
      type: 'object',
      properties: {
        labelSelector: {
          type: 'string',
          description: 'Label selector to filter nodes',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_get_node',
    description: 'Get detailed information about a specific node.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name of the node',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
      required: ['name'],
    },
  },

  // Events and monitoring
  {
    name: 'k8s_get_events',
    description:
      'Get cluster events. Can be filtered by namespace and field selectors. Useful for debugging.',
    inputSchema: {
      type: 'object',
      properties: {
        namespace: {
          type: 'string',
          description: 'Namespace to get events from (omit for all namespaces)',
        },
        fieldSelector: {
          type: 'string',
          description: 'Field selector to filter events',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of events to return',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
    },
  },
  {
    name: 'k8s_get_resource_status',
    description:
      'Get the current status of a Kubernetes resource (pod, deployment, service, or node).',
    inputSchema: {
      type: 'object',
      properties: {
        resourceType: {
          type: 'string',
          enum: ['pod', 'deployment', 'service', 'node'],
          description: 'Type of resource',
        },
        name: {
          type: 'string',
          description: 'Name of the resource',
        },
        namespace: {
          type: 'string',
          description: 'Namespace (not applicable for nodes)',
        },
        format: {
          type: 'string',
          enum: ['json', 'markdown'],
          default: 'markdown',
          description: 'Output format',
        },
      },
      required: ['resourceType', 'name'],
    },
  },
];

// Main server class
class KubernetesMCPServer {
  private server: Server;
  private k8sClient: K8sClient;

  constructor() {
    this.server = new Server(
      {
        name: 'kubernetes-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    try {
      this.k8sClient = new K8sClient();
    } catch (error) {
      console.error('Failed to initialize Kubernetes client:', error);
      process.exit(1);
    }

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: TOOLS,
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        let result: string;

        switch (name) {
          // Context tools
          case 'k8s_list_contexts':
            result = await listContexts(
              this.k8sClient,
              schemas.ListContextsArgsSchema.parse(args)
            );
            break;
          case 'k8s_set_context':
            result = await setContext(this.k8sClient, schemas.SetContextArgsSchema.parse(args));
            break;
          case 'k8s_get_cluster_info':
            result = await getClusterInfo(
              this.k8sClient,
              schemas.GetClusterInfoArgsSchema.parse(args)
            );
            break;

          // Namespace tools
          case 'k8s_list_namespaces':
            result = await listNamespaces(
              this.k8sClient,
              schemas.ListNamespacesArgsSchema.parse(args)
            );
            break;
          case 'k8s_create_namespace':
            result = await createNamespace(
              this.k8sClient,
              schemas.CreateNamespaceArgsSchema.parse(args)
            );
            break;

          // Pod tools
          case 'k8s_list_pods':
            result = await listPods(this.k8sClient, schemas.ListPodsArgsSchema.parse(args));
            break;
          case 'k8s_get_pod':
            result = await getPod(this.k8sClient, schemas.GetPodArgsSchema.parse(args));
            break;
          case 'k8s_get_pod_logs':
            result = await getPodLogs(this.k8sClient, schemas.GetPodLogsArgsSchema.parse(args));
            break;
          case 'k8s_delete_pod':
            result = await deletePod(this.k8sClient, schemas.DeletePodArgsSchema.parse(args));
            break;

          // Deployment tools
          case 'k8s_list_deployments':
            result = await listDeployments(
              this.k8sClient,
              schemas.ListDeploymentsArgsSchema.parse(args)
            );
            break;
          case 'k8s_get_deployment':
            result = await getDeployment(
              this.k8sClient,
              schemas.GetDeploymentArgsSchema.parse(args)
            );
            break;
          case 'k8s_scale_deployment':
            result = await scaleDeployment(
              this.k8sClient,
              schemas.ScaleDeploymentArgsSchema.parse(args)
            );
            break;
          case 'k8s_restart_deployment':
            result = await restartDeployment(
              this.k8sClient,
              schemas.RestartDeploymentArgsSchema.parse(args)
            );
            break;
          case 'k8s_rollback_deployment':
            result = await rollbackDeployment(
              this.k8sClient,
              schemas.RollbackDeploymentArgsSchema.parse(args)
            );
            break;

          // Service tools
          case 'k8s_list_services':
            result = await listServices(
              this.k8sClient,
              schemas.ListServicesArgsSchema.parse(args)
            );
            break;
          case 'k8s_get_service':
            result = await getService(this.k8sClient, schemas.GetServiceArgsSchema.parse(args));
            break;

          // Node tools
          case 'k8s_list_nodes':
            result = await listNodes(this.k8sClient, schemas.ListNodesArgsSchema.parse(args));
            break;
          case 'k8s_get_node':
            result = await getNode(this.k8sClient, schemas.GetNodeArgsSchema.parse(args));
            break;

          // Event tools
          case 'k8s_get_events':
            result = await getEvents(this.k8sClient, schemas.GetEventsArgsSchema.parse(args));
            break;
          case 'k8s_get_resource_status':
            result = await getResourceStatus(
              this.k8sClient,
              schemas.GetResourceStatusArgsSchema.parse(args)
            );
            break;

          default:
            throw new Error(`Unknown tool: ${name}`);
        }

        return {
          content: [{ type: 'text', text: result }],
        };
      } catch (error) {
        if (error instanceof K8sError) {
          let errorMessage = `Error: ${error.message}`;
          if (error.suggestions && error.suggestions.length > 0) {
            errorMessage += '\n\nSuggestions:\n';
            error.suggestions.forEach((suggestion) => {
              errorMessage += `- ${suggestion}\n`;
            });
          }
          return {
            content: [{ type: 'text', text: errorMessage }],
            isError: true,
          };
        }

        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error instanceof Error ? error.message : String(error)}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Kubernetes MCP Server running on stdio');
  }
}

// Start the server
const server = new KubernetesMCPServer();
server.run().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
