import { K8sClient } from '../k8s-client.js';
import {
  ListPodsArgs,
  GetPodArgs,
  GetPodLogsArgs,
  DeletePodArgs,
} from '../types.js';
import { formatPods, formatPod } from './formatters.js';

export async function listPods(client: K8sClient, args: ListPodsArgs): Promise<string> {
  const pods = await client.listPods(
    args.namespace || 'default',
    args.labelSelector,
    args.fieldSelector
  );
  return formatPods(pods, args.format);
}

export async function getPod(client: K8sClient, args: GetPodArgs): Promise<string> {
  const pod = await client.getPod(args.name, args.namespace || 'default');
  return formatPod(pod, args.format);
}

export async function getPodLogs(client: K8sClient, args: GetPodLogsArgs): Promise<string> {
  const logs = await client.getPodLogs(
    args.name,
    args.namespace || 'default',
    args.container,
    args.tailLines,
    args.timestamps
  );

  if (args.follow) {
    return `Streaming logs for pod "${args.name}" (follow mode not supported in MCP, showing recent logs):\n\n${logs}`;
  }

  return `Logs for pod "${args.name}"${args.container ? ` (container: ${args.container})` : ''}:\n\n${logs}`;
}

export async function deletePod(client: K8sClient, args: DeletePodArgs): Promise<string> {
  await client.deletePod(args.name, args.namespace || 'default', args.gracePeriodSeconds);
  return `Pod "${args.name}" in namespace "${args.namespace || 'default'}" deleted successfully`;
}
