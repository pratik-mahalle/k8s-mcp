import * as k8s from '@kubernetes/client-node';
import { OutputFormat, K8sContext, K8sClusterInfo } from '../types.js';

export function formatContexts(contexts: K8sContext[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(contexts, null, 2);
  }

  let markdown = '# Kubernetes Contexts\n\n';
  markdown += '| Current | Name | Cluster | User | Namespace |\n';
  markdown += '|---------|------|---------|------|-----------|\n';

  contexts.forEach((ctx) => {
    const current = ctx.current ? '✓' : '';
    const namespace = ctx.namespace || 'default';
    markdown += `| ${current} | ${ctx.name} | ${ctx.cluster} | ${ctx.user} | ${namespace} |\n`;
  });

  return markdown;
}

export function formatClusterInfo(info: K8sClusterInfo, format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(info, null, 2);
  }

  return `# Cluster Information

**Current Context:** ${info.currentContext}
**API Server:** ${info.apiServerUrl}
**Platform:** ${info.platform}
**API Version:** ${info.version}
`;
}

export function formatNamespaces(namespaces: k8s.V1Namespace[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(namespaces, null, 2);
  }

  let markdown = '# Kubernetes Namespaces\n\n';
  markdown += '| Name | Status | Age |\n';
  markdown += '|------|--------|-----|\n';

  namespaces.forEach((ns) => {
    const name = ns.metadata?.name || 'unknown';
    const status = ns.status?.phase || 'unknown';
    const age = ns.metadata?.creationTimestamp
      ? formatAge(new Date(ns.metadata.creationTimestamp))
      : 'unknown';
    markdown += `| ${name} | ${status} | ${age} |\n`;
  });

  return markdown;
}

export function formatPods(pods: k8s.V1Pod[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(pods, null, 2);
  }

  let markdown = '# Pods\n\n';
  markdown += '| Name | Status | Ready | Restarts | Age | Node |\n';
  markdown += '|------|--------|-------|----------|--------|------|\n';

  pods.forEach((pod) => {
    const name = pod.metadata?.name || 'unknown';
    const phase = pod.status?.phase || 'unknown';
    const readyContainers = pod.status?.containerStatuses?.filter((c) => c.ready).length || 0;
    const totalContainers = pod.status?.containerStatuses?.length || 0;
    const restarts =
      pod.status?.containerStatuses?.reduce((sum, c) => sum + c.restartCount, 0) || 0;
    const age = pod.metadata?.creationTimestamp
      ? formatAge(new Date(pod.metadata.creationTimestamp))
      : 'unknown';
    const node = pod.spec?.nodeName || 'none';

    markdown += `| ${name} | ${phase} | ${readyContainers}/${totalContainers} | ${restarts} | ${age} | ${node} |\n`;
  });

  return markdown;
}

export function formatPod(pod: k8s.V1Pod, format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(pod, null, 2);
  }

  const name = pod.metadata?.name || 'unknown';
  const namespace = pod.metadata?.namespace || 'unknown';
  const phase = pod.status?.phase || 'unknown';
  const node = pod.spec?.nodeName || 'none';
  const ip = pod.status?.podIP || 'none';
  const age = pod.metadata?.creationTimestamp
    ? formatAge(new Date(pod.metadata.creationTimestamp))
    : 'unknown';

  let markdown = `# Pod: ${name}\n\n`;
  markdown += `**Namespace:** ${namespace}\n`;
  markdown += `**Status:** ${phase}\n`;
  markdown += `**Node:** ${node}\n`;
  markdown += `**IP:** ${ip}\n`;
  markdown += `**Age:** ${age}\n\n`;

  // Containers
  if (pod.spec?.containers) {
    markdown += '## Containers\n\n';
    markdown += '| Name | Image | Ready | Restarts | State |\n';
    markdown += '|------|-------|-------|----------|-------|\n';

    pod.spec.containers.forEach((container, idx) => {
      const status = pod.status?.containerStatuses?.[idx];
      const ready = status?.ready ? 'Yes' : 'No';
      const restarts = status?.restartCount || 0;
      const state = status?.state
        ? Object.keys(status.state)[0]
        : 'unknown';

      markdown += `| ${container.name} | ${container.image} | ${ready} | ${restarts} | ${state} |\n`;
    });
    markdown += '\n';
  }

  // Conditions
  if (pod.status?.conditions) {
    markdown += '## Conditions\n\n';
    markdown += '| Type | Status | Reason |\n';
    markdown += '|------|--------|--------|\n';

    pod.status.conditions.forEach((condition) => {
      markdown += `| ${condition.type} | ${condition.status} | ${condition.reason || 'N/A'} |\n`;
    });
    markdown += '\n';
  }

  // Labels
  if (pod.metadata?.labels) {
    markdown += '## Labels\n\n';
    Object.entries(pod.metadata.labels).forEach(([key, value]) => {
      markdown += `- **${key}:** ${value}\n`;
    });
  }

  return markdown;
}

export function formatDeployments(deployments: k8s.V1Deployment[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(deployments, null, 2);
  }

  let markdown = '# Deployments\n\n';
  markdown += '| Name | Ready | Up-to-date | Available | Age |\n';
  markdown += '|------|-------|------------|-----------|-----|\n';

  deployments.forEach((deployment) => {
    const name = deployment.metadata?.name || 'unknown';
    const replicas = deployment.status?.replicas || 0;
    const ready = deployment.status?.readyReplicas || 0;
    const updated = deployment.status?.updatedReplicas || 0;
    const available = deployment.status?.availableReplicas || 0;
    const age = deployment.metadata?.creationTimestamp
      ? formatAge(new Date(deployment.metadata.creationTimestamp))
      : 'unknown';

    markdown += `| ${name} | ${ready}/${replicas} | ${updated} | ${available} | ${age} |\n`;
  });

  return markdown;
}

export function formatDeployment(deployment: k8s.V1Deployment, format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(deployment, null, 2);
  }

  const name = deployment.metadata?.name || 'unknown';
  const namespace = deployment.metadata?.namespace || 'unknown';
  const replicas = deployment.spec?.replicas || 0;
  const ready = deployment.status?.readyReplicas || 0;
  const available = deployment.status?.availableReplicas || 0;
  const age = deployment.metadata?.creationTimestamp
    ? formatAge(new Date(deployment.metadata.creationTimestamp))
    : 'unknown';

  let markdown = `# Deployment: ${name}\n\n`;
  markdown += `**Namespace:** ${namespace}\n`;
  markdown += `**Replicas:** ${ready}/${replicas} ready\n`;
  markdown += `**Available:** ${available}\n`;
  markdown += `**Age:** ${age}\n\n`;

  // Strategy
  if (deployment.spec?.strategy) {
    markdown += `## Strategy\n\n`;
    markdown += `**Type:** ${deployment.spec.strategy.type}\n`;
    if (deployment.spec.strategy.rollingUpdate) {
      const ru = deployment.spec.strategy.rollingUpdate;
      markdown += `**Max Unavailable:** ${ru.maxUnavailable || 'N/A'}\n`;
      markdown += `**Max Surge:** ${ru.maxSurge || 'N/A'}\n`;
    }
    markdown += '\n';
  }

  // Conditions
  if (deployment.status?.conditions) {
    markdown += '## Conditions\n\n';
    markdown += '| Type | Status | Reason | Message |\n';
    markdown += '|------|--------|--------|----------|\n';

    deployment.status.conditions.forEach((condition) => {
      markdown += `| ${condition.type} | ${condition.status} | ${condition.reason || 'N/A'} | ${condition.message || 'N/A'} |\n`;
    });
    markdown += '\n';
  }

  // Pod Template
  if (deployment.spec?.template?.spec?.containers) {
    markdown += '## Containers\n\n';
    markdown += '| Name | Image | Ports |\n';
    markdown += '|------|-------|-------|\n';

    deployment.spec.template.spec.containers.forEach((container) => {
      const ports = container.ports?.map((p) => p.containerPort).join(', ') || 'none';
      markdown += `| ${container.name} | ${container.image} | ${ports} |\n`;
    });
  }

  return markdown;
}

export function formatServices(services: k8s.V1Service[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(services, null, 2);
  }

  let markdown = '# Services\n\n';
  markdown += '| Name | Type | Cluster-IP | External-IP | Ports | Age |\n';
  markdown += '|------|------|------------|-------------|-------|-----|\n';

  services.forEach((service) => {
    const name = service.metadata?.name || 'unknown';
    const type = service.spec?.type || 'unknown';
    const clusterIP = service.spec?.clusterIP || 'none';
    const externalIP =
      service.status?.loadBalancer?.ingress?.[0]?.ip ||
      service.spec?.externalIPs?.[0] ||
      'none';
    const ports =
      service.spec?.ports?.map((p) => `${p.port}/${p.protocol}`).join(', ') || 'none';
    const age = service.metadata?.creationTimestamp
      ? formatAge(new Date(service.metadata.creationTimestamp))
      : 'unknown';

    markdown += `| ${name} | ${type} | ${clusterIP} | ${externalIP} | ${ports} | ${age} |\n`;
  });

  return markdown;
}

export function formatService(service: k8s.V1Service, format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(service, null, 2);
  }

  const name = service.metadata?.name || 'unknown';
  const namespace = service.metadata?.namespace || 'unknown';
  const type = service.spec?.type || 'unknown';
  const clusterIP = service.spec?.clusterIP || 'none';
  const age = service.metadata?.creationTimestamp
    ? formatAge(new Date(service.metadata.creationTimestamp))
    : 'unknown';

  let markdown = `# Service: ${name}\n\n`;
  markdown += `**Namespace:** ${namespace}\n`;
  markdown += `**Type:** ${type}\n`;
  markdown += `**Cluster IP:** ${clusterIP}\n`;
  markdown += `**Age:** ${age}\n\n`;

  // Ports
  if (service.spec?.ports) {
    markdown += '## Ports\n\n';
    markdown += '| Name | Protocol | Port | TargetPort | NodePort |\n';
    markdown += '|------|----------|------|------------|----------|\n';

    service.spec.ports.forEach((port) => {
      const name = port.name || 'unnamed';
      const nodePort = port.nodePort || 'N/A';
      markdown += `| ${name} | ${port.protocol} | ${port.port} | ${port.targetPort} | ${nodePort} |\n`;
    });
    markdown += '\n';
  }

  // Selector
  if (service.spec?.selector) {
    markdown += '## Selector\n\n';
    Object.entries(service.spec.selector).forEach(([key, value]) => {
      markdown += `- **${key}:** ${value}\n`;
    });
  }

  return markdown;
}

export function formatNodes(nodes: k8s.V1Node[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(nodes, null, 2);
  }

  let markdown = '# Nodes\n\n';
  markdown += '| Name | Status | Roles | Version | OS | Age |\n';
  markdown += '|------|--------|-------|---------|-------|-----|\n';

  nodes.forEach((node) => {
    const name = node.metadata?.name || 'unknown';
    const ready =
      node.status?.conditions?.find((c) => c.type === 'Ready')?.status === 'True'
        ? 'Ready'
        : 'NotReady';
    const roles =
      Object.keys(node.metadata?.labels || {})
        .filter((key) => key.startsWith('node-role.kubernetes.io/'))
        .map((key) => key.replace('node-role.kubernetes.io/', ''))
        .join(', ') || 'none';
    const version = node.status?.nodeInfo?.kubeletVersion || 'unknown';
    const os = node.status?.nodeInfo?.osImage || 'unknown';
    const age = node.metadata?.creationTimestamp
      ? formatAge(new Date(node.metadata.creationTimestamp))
      : 'unknown';

    markdown += `| ${name} | ${ready} | ${roles} | ${version} | ${os} | ${age} |\n`;
  });

  return markdown;
}

export function formatNode(node: k8s.V1Node, format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(node, null, 2);
  }

  const name = node.metadata?.name || 'unknown';
  const age = node.metadata?.creationTimestamp
    ? formatAge(new Date(node.metadata.creationTimestamp))
    : 'unknown';

  let markdown = `# Node: ${name}\n\n`;
  markdown += `**Age:** ${age}\n\n`;

  // Node Info
  if (node.status?.nodeInfo) {
    const info = node.status.nodeInfo;
    markdown += '## System Info\n\n';
    markdown += `- **OS:** ${info.osImage}\n`;
    markdown += `- **Kernel:** ${info.kernelVersion}\n`;
    markdown += `- **Container Runtime:** ${info.containerRuntimeVersion}\n`;
    markdown += `- **Kubelet Version:** ${info.kubeletVersion}\n`;
    markdown += `- **Architecture:** ${info.architecture}\n\n`;
  }

  // Conditions
  if (node.status?.conditions) {
    markdown += '## Conditions\n\n';
    markdown += '| Type | Status | Reason | Message |\n';
    markdown += '|------|--------|--------|----------|\n';

    node.status.conditions.forEach((condition) => {
      markdown += `| ${condition.type} | ${condition.status} | ${condition.reason || 'N/A'} | ${condition.message || 'N/A'} |\n`;
    });
    markdown += '\n';
  }

  // Capacity
  if (node.status?.capacity) {
    markdown += '## Capacity\n\n';
    markdown += '| Resource | Capacity | Allocatable |\n';
    markdown += '|----------|----------|-------------|\n';

    const capacity = node.status.capacity;
    const allocatable = node.status.allocatable || {};

    Object.keys(capacity).forEach((key) => {
      markdown += `| ${key} | ${capacity[key]} | ${allocatable[key] || 'N/A'} |\n`;
    });
  }

  return markdown;
}

export function formatEvents(events: k8s.CoreV1Event[], format: OutputFormat): string {
  if (format === 'json') {
    return JSON.stringify(events, null, 2);
  }

  let markdown = '# Events\n\n';
  markdown += '| Type | Reason | Object | Message | Age |\n';
  markdown += '|------|--------|--------|---------|-----|\n';

  events.forEach((event) => {
    const type = event.type || 'unknown';
    const reason = event.reason || 'unknown';
    const object = event.involvedObject
      ? `${event.involvedObject.kind}/${event.involvedObject.name}`
      : 'unknown';
    const message = event.message || 'N/A';
    const age = event.lastTimestamp
      ? formatAge(new Date(event.lastTimestamp))
      : event.eventTime
      ? formatAge(new Date(event.eventTime))
      : 'unknown';

    markdown += `| ${type} | ${reason} | ${object} | ${message.substring(0, 50)}... | ${age} |\n`;
  });

  return markdown;
}

function formatAge(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay > 0) return `${diffDay}d`;
  if (diffHour > 0) return `${diffHour}h`;
  if (diffMin > 0) return `${diffMin}m`;
  return `${diffSec}s`;
}
