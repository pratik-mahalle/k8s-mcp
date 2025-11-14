import { K8sClient } from '../k8s-client.js';
import { GetEventsArgs, GetResourceStatusArgs } from '../types.js';
import { formatEvents } from './formatters.js';

export async function getEvents(client: K8sClient, args: GetEventsArgs): Promise<string> {
  const events = await client.getEvents(args.namespace, args.fieldSelector, args.limit);
  return formatEvents(events, args.format);
}

export async function getResourceStatus(
  client: K8sClient,
  args: GetResourceStatusArgs
): Promise<string> {
  const namespace = args.namespace || 'default';

  let status: string;

  switch (args.resourceType) {
    case 'pod': {
      const pod = await client.getPod(args.name, namespace);
      status = `Pod "${args.name}" status: ${pod.status?.phase || 'unknown'}`;
      if (pod.status?.conditions) {
        const readyCondition = pod.status.conditions.find((c) => c.type === 'Ready');
        if (readyCondition) {
          status += `\nReady: ${readyCondition.status}`;
          if (readyCondition.reason) {
            status += ` (${readyCondition.reason})`;
          }
        }
      }
      break;
    }
    case 'deployment': {
      const deployment = await client.getDeployment(args.name, namespace);
      const ready = deployment.status?.readyReplicas || 0;
      const desired = deployment.spec?.replicas || 0;
      status = `Deployment "${args.name}" status: ${ready}/${desired} replicas ready`;
      if (deployment.status?.conditions) {
        const availableCondition = deployment.status.conditions.find(
          (c) => c.type === 'Available'
        );
        if (availableCondition) {
          status += `\nAvailable: ${availableCondition.status}`;
        }
      }
      break;
    }
    case 'service': {
      const service = await client.getService(args.name, namespace);
      status = `Service "${args.name}" type: ${service.spec?.type || 'unknown'}`;
      status += `\nCluster IP: ${service.spec?.clusterIP || 'none'}`;
      if (service.spec?.type === 'LoadBalancer') {
        const lb = service.status?.loadBalancer?.ingress?.[0];
        status += `\nExternal IP: ${lb?.ip || lb?.hostname || 'pending'}`;
      }
      break;
    }
    case 'node': {
      const node = await client.getNode(args.name);
      const readyCondition = node.status?.conditions?.find((c) => c.type === 'Ready');
      status = `Node "${args.name}" status: ${readyCondition?.status === 'True' ? 'Ready' : 'NotReady'}`;
      if (readyCondition?.reason) {
        status += ` (${readyCondition.reason})`;
      }
      break;
    }
    default:
      throw new Error(`Unsupported resource type: ${args.resourceType}`);
  }

  return status;
}
