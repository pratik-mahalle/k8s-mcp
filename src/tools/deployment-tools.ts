import { K8sClient } from '../k8s-client.js';
import {
  ListDeploymentsArgs,
  GetDeploymentArgs,
  ScaleDeploymentArgs,
  RestartDeploymentArgs,
  RollbackDeploymentArgs,
} from '../types.js';
import { formatDeployments, formatDeployment } from './formatters.js';

export async function listDeployments(
  client: K8sClient,
  args: ListDeploymentsArgs
): Promise<string> {
  const deployments = await client.listDeployments(
    args.namespace || 'default',
    args.labelSelector
  );
  return formatDeployments(deployments, args.format);
}

export async function getDeployment(
  client: K8sClient,
  args: GetDeploymentArgs
): Promise<string> {
  const deployment = await client.getDeployment(args.name, args.namespace || 'default');
  return formatDeployment(deployment, args.format);
}

export async function scaleDeployment(
  client: K8sClient,
  args: ScaleDeploymentArgs
): Promise<string> {
  const deployment = await client.scaleDeployment(
    args.name,
    args.namespace || 'default',
    args.replicas
  );
  return `Deployment "${args.name}" scaled to ${args.replicas} replicas. Current status: ${deployment.status?.readyReplicas || 0}/${args.replicas} ready`;
}

export async function restartDeployment(
  client: K8sClient,
  args: RestartDeploymentArgs
): Promise<string> {
  await client.restartDeployment(args.name, args.namespace || 'default');
  return `Deployment "${args.name}" in namespace "${args.namespace || 'default'}" is being restarted`;
}

export async function rollbackDeployment(
  client: K8sClient,
  args: RollbackDeploymentArgs
): Promise<string> {
  await client.rollbackDeployment(args.name, args.namespace || 'default', args.toRevision);
  return `Deployment "${args.name}" rollback initiated${args.toRevision ? ` to revision ${args.toRevision}` : ''}`;
}
