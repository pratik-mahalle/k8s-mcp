import { z } from 'zod';

// Common schemas
export const OutputFormatSchema = z.enum(['json', 'markdown']).default('markdown');
export const NamespaceSchema = z.string().min(1).optional();
export const LabelSelectorSchema = z.string().optional();
export const FieldSelectorSchema = z.string().optional();

// Context schemas
export const ListContextsArgsSchema = z.object({
  format: OutputFormatSchema,
});

export const SetContextArgsSchema = z.object({
  contextName: z.string().min(1).describe('Name of the context to switch to'),
});

export const GetClusterInfoArgsSchema = z.object({
  format: OutputFormatSchema,
});

// Namespace schemas
export const ListNamespacesArgsSchema = z.object({
  format: OutputFormatSchema,
});

export const CreateNamespaceArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the namespace to create'),
});

// Pod schemas
export const ListPodsArgsSchema = z.object({
  namespace: NamespaceSchema.describe('Namespace to list pods from. Defaults to "default"'),
  labelSelector: LabelSelectorSchema.describe('Label selector to filter pods (e.g., "app=nginx")'),
  fieldSelector: FieldSelectorSchema.describe('Field selector to filter pods (e.g., "status.phase=Running")'),
  format: OutputFormatSchema,
});

export const GetPodArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the pod'),
  namespace: NamespaceSchema.describe('Namespace of the pod. Defaults to "default"'),
  format: OutputFormatSchema,
});

export const GetPodLogsArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the pod'),
  namespace: NamespaceSchema.describe('Namespace of the pod. Defaults to "default"'),
  container: z.string().optional().describe('Container name (required for multi-container pods)'),
  tailLines: z.number().int().positive().optional().describe('Number of lines to tail from the end of logs'),
  follow: z.boolean().default(false).describe('Stream logs continuously'),
  timestamps: z.boolean().default(false).describe('Include timestamps in log output'),
});

export const DeletePodArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the pod to delete'),
  namespace: NamespaceSchema.describe('Namespace of the pod. Defaults to "default"'),
  gracePeriodSeconds: z.number().int().min(0).optional().describe('Grace period in seconds before force deletion'),
});

// Deployment schemas
export const ListDeploymentsArgsSchema = z.object({
  namespace: NamespaceSchema.describe('Namespace to list deployments from. Defaults to "default"'),
  labelSelector: LabelSelectorSchema.describe('Label selector to filter deployments'),
  format: OutputFormatSchema,
});

export const GetDeploymentArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the deployment'),
  namespace: NamespaceSchema.describe('Namespace of the deployment. Defaults to "default"'),
  format: OutputFormatSchema,
});

export const ScaleDeploymentArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the deployment to scale'),
  namespace: NamespaceSchema.describe('Namespace of the deployment. Defaults to "default"'),
  replicas: z.number().int().min(0).describe('Desired number of replicas'),
});

export const RestartDeploymentArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the deployment to restart'),
  namespace: NamespaceSchema.describe('Namespace of the deployment. Defaults to "default"'),
});

export const RollbackDeploymentArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the deployment to rollback'),
  namespace: NamespaceSchema.describe('Namespace of the deployment. Defaults to "default"'),
  toRevision: z.number().int().positive().optional().describe('Specific revision to rollback to (defaults to previous)'),
});

// Service schemas
export const ListServicesArgsSchema = z.object({
  namespace: NamespaceSchema.describe('Namespace to list services from. Defaults to "default"'),
  labelSelector: LabelSelectorSchema.describe('Label selector to filter services'),
  format: OutputFormatSchema,
});

export const GetServiceArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the service'),
  namespace: NamespaceSchema.describe('Namespace of the service. Defaults to "default"'),
  format: OutputFormatSchema,
});

// Node schemas
export const ListNodesArgsSchema = z.object({
  labelSelector: LabelSelectorSchema.describe('Label selector to filter nodes'),
  format: OutputFormatSchema,
});

export const GetNodeArgsSchema = z.object({
  name: z.string().min(1).describe('Name of the node'),
  format: OutputFormatSchema,
});

// Events schemas
export const GetEventsArgsSchema = z.object({
  namespace: NamespaceSchema.describe('Namespace to get events from. Omit for all namespaces'),
  fieldSelector: FieldSelectorSchema.describe('Field selector to filter events'),
  limit: z.number().int().positive().optional().describe('Maximum number of events to return'),
  format: OutputFormatSchema,
});

// Resource status schemas
export const GetResourceStatusArgsSchema = z.object({
  resourceType: z.enum(['pod', 'deployment', 'service', 'node']).describe('Type of resource'),
  name: z.string().min(1).describe('Name of the resource'),
  namespace: NamespaceSchema.describe('Namespace (not applicable for nodes)'),
  format: OutputFormatSchema,
});

// Type exports
export type OutputFormat = z.infer<typeof OutputFormatSchema>;
export type ListContextsArgs = z.infer<typeof ListContextsArgsSchema>;
export type SetContextArgs = z.infer<typeof SetContextArgsSchema>;
export type GetClusterInfoArgs = z.infer<typeof GetClusterInfoArgsSchema>;
export type ListNamespacesArgs = z.infer<typeof ListNamespacesArgsSchema>;
export type CreateNamespaceArgs = z.infer<typeof CreateNamespaceArgsSchema>;
export type ListPodsArgs = z.infer<typeof ListPodsArgsSchema>;
export type GetPodArgs = z.infer<typeof GetPodArgsSchema>;
export type GetPodLogsArgs = z.infer<typeof GetPodLogsArgsSchema>;
export type DeletePodArgs = z.infer<typeof DeletePodArgsSchema>;
export type ListDeploymentsArgs = z.infer<typeof ListDeploymentsArgsSchema>;
export type GetDeploymentArgs = z.infer<typeof GetDeploymentArgsSchema>;
export type ScaleDeploymentArgs = z.infer<typeof ScaleDeploymentArgsSchema>;
export type RestartDeploymentArgs = z.infer<typeof RestartDeploymentArgsSchema>;
export type RollbackDeploymentArgs = z.infer<typeof RollbackDeploymentArgsSchema>;
export type ListServicesArgs = z.infer<typeof ListServicesArgsSchema>;
export type GetServiceArgs = z.infer<typeof GetServiceArgsSchema>;
export type ListNodesArgs = z.infer<typeof ListNodesArgsSchema>;
export type GetNodeArgs = z.infer<typeof GetNodeArgsSchema>;
export type GetEventsArgs = z.infer<typeof GetEventsArgsSchema>;
export type GetResourceStatusArgs = z.infer<typeof GetResourceStatusArgsSchema>;

// Kubernetes resource interfaces
export interface K8sContext {
  name: string;
  cluster: string;
  user: string;
  namespace?: string;
  current: boolean;
}

export interface K8sClusterInfo {
  version: string;
  platform: string;
  currentContext: string;
  apiServerUrl: string;
}

// Error handling
export class K8sError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly suggestions?: string[]
  ) {
    super(message);
    this.name = 'K8sError';
  }
}
