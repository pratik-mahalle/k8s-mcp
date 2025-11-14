import { K8sClient } from '../k8s-client.js';
import { ListServicesArgs, GetServiceArgs } from '../types.js';
import { formatServices, formatService } from './formatters.js';

export async function listServices(client: K8sClient, args: ListServicesArgs): Promise<string> {
  const services = await client.listServices(args.namespace || 'default', args.labelSelector);
  return formatServices(services, args.format);
}

export async function getService(client: K8sClient, args: GetServiceArgs): Promise<string> {
  const service = await client.getService(args.name, args.namespace || 'default');
  return formatService(service, args.format);
}
