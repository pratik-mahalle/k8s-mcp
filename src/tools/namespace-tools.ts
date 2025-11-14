import { K8sClient } from '../k8s-client.js';
import { ListNamespacesArgs, CreateNamespaceArgs } from '../types.js';
import { formatNamespaces } from './formatters.js';

export async function listNamespaces(
  client: K8sClient,
  args: ListNamespacesArgs
): Promise<string> {
  const namespaces = await client.listNamespaces();
  return formatNamespaces(namespaces, args.format);
}

export async function createNamespace(
  client: K8sClient,
  args: CreateNamespaceArgs
): Promise<string> {
  const namespace = await client.createNamespace(args.name);
  return `Namespace "${namespace.metadata?.name}" created successfully`;
}
