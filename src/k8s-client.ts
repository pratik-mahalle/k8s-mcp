import * as k8s from '@kubernetes/client-node';
import { K8sError, K8sContext, K8sClusterInfo } from './types.js';

export class K8sClient {
  private kc: k8s.KubeConfig;
  private coreV1Api: k8s.CoreV1Api;
  private appsV1Api: k8s.AppsV1Api;

  constructor() {
    this.kc = new k8s.KubeConfig();
    try {
      this.kc.loadFromDefault();
    } catch (error) {
      throw new K8sError(
        'Failed to load kubeconfig',
        'KUBECONFIG_LOAD_ERROR',
        [
          'Ensure kubectl is installed and configured',
          'Check that ~/.kube/config exists and is readable',
          'Set KUBECONFIG environment variable if using a custom location',
        ]
      );
    }

    this.coreV1Api = this.kc.makeApiClient(k8s.CoreV1Api);
    this.appsV1Api = this.kc.makeApiClient(k8s.AppsV1Api);
  }

  // Context management
  listContexts(): K8sContext[] {
    const contexts = this.kc.getContexts();
    const currentContext = this.kc.getCurrentContext();

    return contexts.map((ctx) => ({
      name: ctx.name,
      cluster: ctx.cluster,
      user: ctx.user,
      namespace: ctx.namespace,
      current: ctx.name === currentContext,
    }));
  }

  setContext(contextName: string): void {
    try {
      this.kc.setCurrentContext(contextName);
      // Recreate API clients with new context
      this.coreV1Api = this.kc.makeApiClient(k8s.CoreV1Api);
      this.appsV1Api = this.kc.makeApiClient(k8s.AppsV1Api);
    } catch (error) {
      throw new K8sError(
        `Context "${contextName}" not found`,
        'CONTEXT_NOT_FOUND',
        [
          'List available contexts with k8s_list_contexts',
          'Ensure the context exists in your kubeconfig',
        ]
      );
    }
  }

  getCurrentContext(): string {
    return this.kc.getCurrentContext();
  }

  async getClusterInfo(): Promise<K8sClusterInfo> {
    try {
      const versionApi = this.kc.makeApiClient(k8s.VersionApi);
      const versionInfo = await versionApi.getCode();
      const currentContext = this.kc.getCurrentContext();
      const cluster = this.kc.getCurrentCluster();

      return {
        version: versionInfo.body.gitVersion || 'unknown',
        platform: cluster?.name || 'unknown',
        currentContext,
        apiServerUrl: cluster?.server || 'unknown',
      };
    } catch (error) {
      throw this.handleK8sError(error, 'Failed to get cluster info');
    }
  }

  // Namespace operations
  async listNamespaces(): Promise<k8s.V1Namespace[]> {
    try {
      const response = await this.coreV1Api.listNamespace();
      return response.body.items;
    } catch (error) {
      throw this.handleK8sError(error, 'Failed to list namespaces');
    }
  }

  async createNamespace(name: string): Promise<k8s.V1Namespace> {
    try {
      const namespace: k8s.V1Namespace = {
        metadata: { name },
      };
      const response = await this.coreV1Api.createNamespace(namespace);
      return response.body;
    } catch (error) {
      if (error && typeof error === 'object' && 'response' in error) {
        const responseError = error as { response: { statusCode: number } };
        if (responseError.response?.statusCode === 409) {
          throw new K8sError(
            `Namespace "${name}" already exists`,
            'NAMESPACE_ALREADY_EXISTS',
            ['Use a different namespace name', 'List existing namespaces with k8s_list_namespaces']
          );
        }
      }
      throw this.handleK8sError(error, `Failed to create namespace "${name}"`);
    }
  }

  // Pod operations
  async listPods(
    namespace: string = 'default',
    labelSelector?: string,
    fieldSelector?: string
  ): Promise<k8s.V1Pod[]> {
    try {
      const response = await this.coreV1Api.listNamespacedPod(
        namespace,
        undefined,
        undefined,
        undefined,
        fieldSelector,
        labelSelector
      );
      return response.body.items;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to list pods in namespace "${namespace}"`);
    }
  }

  async getPod(name: string, namespace: string = 'default'): Promise<k8s.V1Pod> {
    try {
      const response = await this.coreV1Api.readNamespacedPod(name, namespace);
      return response.body;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to get pod "${name}" in namespace "${namespace}"`);
    }
  }

  async getPodLogs(
    name: string,
    namespace: string = 'default',
    container?: string,
    tailLines?: number,
    timestamps: boolean = false
  ): Promise<string> {
    try {
      const response = await this.coreV1Api.readNamespacedPodLog(
        name,
        namespace,
        container,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        tailLines,
        timestamps
      );
      return response.body;
    } catch (error) {
      if (error && typeof error === 'object' && 'response' in error) {
        const responseError = error as { response: { statusCode: number; body?: { message?: string } } };
        if (responseError.response?.statusCode === 400) {
          const message = responseError.response.body?.message || '';
          if (message.includes('container')) {
            throw new K8sError(
              `Container specification error for pod "${name}"`,
              'CONTAINER_ERROR',
              [
                'Specify container name if pod has multiple containers',
                'List containers with k8s_get_pod to see available containers',
              ]
            );
          }
        }
      }
      throw this.handleK8sError(error, `Failed to get logs for pod "${name}"`);
    }
  }

  async deletePod(
    name: string,
    namespace: string = 'default',
    gracePeriodSeconds?: number
  ): Promise<void> {
    try {
      await this.coreV1Api.deleteNamespacedPod(
        name,
        namespace,
        undefined,
        undefined,
        gracePeriodSeconds
      );
    } catch (error) {
      throw this.handleK8sError(error, `Failed to delete pod "${name}"`);
    }
  }

  // Deployment operations
  async listDeployments(
    namespace: string = 'default',
    labelSelector?: string
  ): Promise<k8s.V1Deployment[]> {
    try {
      const response = await this.appsV1Api.listNamespacedDeployment(
        namespace,
        undefined,
        undefined,
        undefined,
        undefined,
        labelSelector
      );
      return response.body.items;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to list deployments in namespace "${namespace}"`);
    }
  }

  async getDeployment(name: string, namespace: string = 'default'): Promise<k8s.V1Deployment> {
    try {
      const response = await this.appsV1Api.readNamespacedDeployment(name, namespace);
      return response.body;
    } catch (error) {
      throw this.handleK8sError(
        error,
        `Failed to get deployment "${name}" in namespace "${namespace}"`
      );
    }
  }

  async scaleDeployment(
    name: string,
    namespace: string = 'default',
    replicas: number
  ): Promise<k8s.V1Deployment> {
    try {
      const deployment = await this.getDeployment(name, namespace);
      if (!deployment.spec) {
        throw new K8sError('Deployment spec is missing', 'INVALID_DEPLOYMENT', []);
      }

      deployment.spec.replicas = replicas;
      const response = await this.appsV1Api.patchNamespacedDeployment(
        name,
        namespace,
        deployment,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        { headers: { 'Content-Type': 'application/merge-patch+json' } }
      );
      return response.body;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to scale deployment "${name}" to ${replicas} replicas`);
    }
  }

  async restartDeployment(name: string, namespace: string = 'default'): Promise<k8s.V1Deployment> {
    try {
      const deployment = await this.getDeployment(name, namespace);
      if (!deployment.spec?.template?.metadata) {
        throw new K8sError('Deployment template metadata is missing', 'INVALID_DEPLOYMENT', []);
      }

      // Add/update restart annotation
      if (!deployment.spec.template.metadata.annotations) {
        deployment.spec.template.metadata.annotations = {};
      }
      deployment.spec.template.metadata.annotations['kubectl.kubernetes.io/restartedAt'] =
        new Date().toISOString();

      const response = await this.appsV1Api.patchNamespacedDeployment(
        name,
        namespace,
        deployment,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        { headers: { 'Content-Type': 'application/merge-patch+json' } }
      );
      return response.body;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to restart deployment "${name}"`);
    }
  }

  async rollbackDeployment(
    name: string,
    namespace: string = 'default',
    toRevision?: number
  ): Promise<void> {
    try {
      // Note: Direct rollback API is deprecated, using annotation-based approach
      const deployment = await this.getDeployment(name, namespace);
      if (!deployment.metadata) {
        throw new K8sError('Deployment metadata is missing', 'INVALID_DEPLOYMENT', []);
      }

      if (!deployment.metadata.annotations) {
        deployment.metadata.annotations = {};
      }

      if (toRevision) {
        deployment.metadata.annotations['deployment.kubernetes.io/revision'] =
          toRevision.toString();
      }

      await this.appsV1Api.patchNamespacedDeployment(
        name,
        namespace,
        deployment,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        { headers: { 'Content-Type': 'application/merge-patch+json' } }
      );
    } catch (error) {
      throw this.handleK8sError(
        error,
        `Failed to rollback deployment "${name}"${toRevision ? ` to revision ${toRevision}` : ''}`
      );
    }
  }

  // Service operations
  async listServices(
    namespace: string = 'default',
    labelSelector?: string
  ): Promise<k8s.V1Service[]> {
    try {
      const response = await this.coreV1Api.listNamespacedService(
        namespace,
        undefined,
        undefined,
        undefined,
        undefined,
        labelSelector
      );
      return response.body.items;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to list services in namespace "${namespace}"`);
    }
  }

  async getService(name: string, namespace: string = 'default'): Promise<k8s.V1Service> {
    try {
      const response = await this.coreV1Api.readNamespacedService(name, namespace);
      return response.body;
    } catch (error) {
      throw this.handleK8sError(
        error,
        `Failed to get service "${name}" in namespace "${namespace}"`
      );
    }
  }

  // Node operations
  async listNodes(labelSelector?: string): Promise<k8s.V1Node[]> {
    try {
      const response = await this.coreV1Api.listNode(
        undefined,
        undefined,
        undefined,
        undefined,
        labelSelector
      );
      return response.body.items;
    } catch (error) {
      throw this.handleK8sError(error, 'Failed to list nodes');
    }
  }

  async getNode(name: string): Promise<k8s.V1Node> {
    try {
      const response = await this.coreV1Api.readNode(name);
      return response.body;
    } catch (error) {
      throw this.handleK8sError(error, `Failed to get node "${name}"`);
    }
  }

  // Events operations
  async getEvents(
    namespace?: string,
    fieldSelector?: string,
    limit?: number
  ): Promise<k8s.CoreV1Event[]> {
    try {
      let response;
      if (namespace) {
        response = await this.coreV1Api.listNamespacedEvent(
          namespace,
          undefined,
          undefined,
          undefined,
          fieldSelector,
          undefined,
          limit
        );
      } else {
        response = await this.coreV1Api.listEventForAllNamespaces(
          undefined,
          undefined,
          fieldSelector,
          undefined,
          limit
        );
      }
      return response.body.items;
    } catch (error) {
      throw this.handleK8sError(
        error,
        `Failed to get events${namespace ? ` in namespace "${namespace}"` : ''}`
      );
    }
  }

  // Error handler
  private handleK8sError(error: unknown, context: string): K8sError {
    if (error instanceof K8sError) {
      return error;
    }

    if (error && typeof error === 'object' && 'response' in error) {
      const responseError = error as {
        response: { statusCode: number; body?: { message?: string } };
      };
      const statusCode = responseError.response?.statusCode;
      const message = responseError.response?.body?.message || 'Unknown error';

      switch (statusCode) {
        case 401:
          return new K8sError(`${context}: Authentication failed`, 'AUTH_ERROR', [
            'Check your kubeconfig credentials',
            'Ensure you have valid cluster access',
          ]);
        case 403:
          return new K8sError(`${context}: Permission denied`, 'PERMISSION_DENIED', [
            'Verify your RBAC permissions',
            'Contact your cluster administrator',
          ]);
        case 404:
          return new K8sError(`${context}: Resource not found`, 'NOT_FOUND', [
            'Check the resource name and namespace',
            'List available resources to verify',
          ]);
        case 409:
          return new K8sError(`${context}: Resource conflict`, 'CONFLICT', [
            'Resource may already exist',
            'Try a different name or update the existing resource',
          ]);
        default:
          return new K8sError(`${context}: ${message}`, 'API_ERROR', [
            'Check cluster connectivity',
            'Verify resource specifications',
          ]);
      }
    }

    return new K8sError(
      `${context}: ${error instanceof Error ? error.message : String(error)}`,
      'UNKNOWN_ERROR',
      ['Check cluster connectivity', 'Review error details']
    );
  }
}
