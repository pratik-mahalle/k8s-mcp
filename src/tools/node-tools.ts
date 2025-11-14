import { K8sClient } from '../k8s-client.js';
import { ListNodesArgs, GetNodeArgs } from '../types.js';
import { formatNodes, formatNode } from './formatters.js';

export async function listNodes(client: K8sClient, args: ListNodesArgs): Promise<string> {
  const nodes = await client.listNodes(args.labelSelector);
  return formatNodes(nodes, args.format);
}

export async function getNode(client: K8sClient, args: GetNodeArgs): Promise<string> {
  const node = await client.getNode(args.name);
  return formatNode(node, args.format);
}
