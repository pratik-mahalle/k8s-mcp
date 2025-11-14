import { K8sClient } from '../k8s-client.js';
import { ListContextsArgs, SetContextArgs, GetClusterInfoArgs } from '../types.js';
import { formatContexts, formatClusterInfo } from './formatters.js';

export async function listContexts(client: K8sClient, args: ListContextsArgs): Promise<string> {
  const contexts = client.listContexts();
  return formatContexts(contexts, args.format);
}

export async function setContext(client: K8sClient, args: SetContextArgs): Promise<string> {
  client.setContext(args.contextName);
  return `Successfully switched to context "${args.contextName}"`;
}

export async function getClusterInfo(
  client: K8sClient,
  args: GetClusterInfoArgs
): Promise<string> {
  const info = await client.getClusterInfo();
  return formatClusterInfo(info, args.format);
}
