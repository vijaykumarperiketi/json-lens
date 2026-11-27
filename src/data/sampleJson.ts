import { JsonSamplePreset } from '../types/json';

export const SAMPLE_PRESETS: JsonSamplePreset[] = [
  {
    id: 'cloud-telemetry',
    name: 'Cloud Edge & Service Telemetry',
    badge: 'Default',
    description: 'Distributed gateway configuration, regional metrics, and feature flags',
    data: {
      service: 'edge-gateway-prod',
      version: '2.14.0',
      environment: 'production',
      deployedAt: '2026-11-27T08:45:00Z',
      healthy: true,
      cluster: {
        id: 'cls_us_east_01',
        region: 'us-east-1',
        zones: ['use1-az1', 'use1-az2', 'use1-az4'],
        autoscaling: {
          enabled: true,
          minReplicas: 4,
          maxReplicas: 32,
          activeReplicas: 8,
          targetCpuUtilization: 0.72
        }
      },
      telemetry: {
        windowSeconds: 300,
        requestsPerSecond: 14820.5,
        errorRate: 0.0004,
        latencyMs: {
          p50: 4.2,
          p95: 14.8,
          p99: 38.6,
          max: 142.0
        },
        lastIncidentId: null
      },
      upstreams: [
        {
          name: 'auth-identity-svc',
          protocol: 'grpc',
          endpoint: 'internal://auth.mesh.local:9090',
          timeoutMs: 1200,
          circuitBreakerOpen: false,
          tags: ['critical', 'zero-trust', 'mTLS']
        },
        {
          name: 'billing-ledger-svc',
          protocol: 'https',
          endpoint: 'internal://ledger.mesh.local:8443',
          timeoutMs: 2500,
          circuitBreakerOpen: false,
          tags: ['pci-dss', 'financial', 'idempotent']
        },
        {
          name: 'search-indexer-svc',
          protocol: 'http',
          endpoint: 'internal://indexer.mesh.local:8080',
          timeoutMs: 3000,
          circuitBreakerOpen: true,
          tags: ['async', 'read-replica']
        }
      ],
      featureFlags: {
        enableAdaptiveRateLimiting: true,
        enableBrotliCompression: true,
        strictSchemaValidation: false,
        canaryTrafficWeight: 0.15,
        maintenanceBanner: null
      }
    }
  },
  {
    id: 'ecommerce-order',
    name: 'E-Commerce Checkout Event',
    badge: 'Webhook',
    description: 'Order fulfillment event with line items, customer metadata, and payment intent',
    data: {
      eventId: 'evt_3Q9xLm2eZvKYlo2C08a9bK1z',
      eventType: 'order.payment_succeeded',
      createdAt: '2026-11-27T09:12:34Z',
      livemode: true,
      order: {
        orderNumber: 'ORD-2026-88412',
        currency: 'USD',
        status: 'processing',
        customer: {
          id: 'cus_NffrFeUfNV2Hib',
          name: 'Elena Rostova',
          email: 'elena.rostova@example.dev',
          tier: 'enterprise',
          taxExempt: false
        },
        items: [
          {
            sku: 'HW-KEY-PRO-01',
            title: 'Hardware Security Key (USB-C / NFC)',
            quantity: 2,
            unitPriceCents: 5500,
            discountCents: 500,
            digitalDelivery: false
          },
          {
            sku: 'SUB-TEAM-ANNUAL',
            title: 'Developer Cloud Team Seat (Annual)',
            quantity: 5,
            unitPriceCents: 14900,
            discountCents: 0,
            digitalDelivery: true
          }
        ],
        totals: {
          subtotalCents: 85500,
          discountCents: 500,
          taxCents: 7012,
          shippingCents: 0,
          grandTotalCents: 92012
        },
        shippingAddress: {
          line1: '742 Evergreen Terrace',
          line2: 'Suite 400',
          city: 'Austin',
          state: 'TX',
          postalCode: '78701',
          country: 'US'
        },
        notes: null
      }
    }
  },
  {
    id: 'ai-agent-trace',
    name: 'AI Workflow Execution Trace',
    badge: 'AI / LLM',
    description: 'Structured model invocation trace with tool calls, token metrics, and guardrails',
    data: {
      traceId: 'tr_99481a7c-4d2e-4f10-9a1b-8c7e2f4b1029',
      model: 'claude-4-sonnet-2026',
      status: 'completed',
      streaming: true,
      usage: {
        inputTokens: 3420,
        cachedInputTokens: 2800,
        outputTokens: 612,
        totalTokens: 4032,
        estimatedCostUsd: 0.0114
      },
      guardrails: {
        piiRedacted: true,
        promptInjectionDetected: false,
        policyVersion: 'v3.2',
        flaggedCategories: []
      },
      steps: [
        {
          stepIndex: 1,
          type: 'tool_call',
          toolName: 'query_metrics_store',
          durationMs: 184,
          arguments: {
            metric: 'http_requests_total',
            interval: '5m',
            filters: { status: '5xx', region: 'eu-central-1' }
          },
          succeeded: true
        },
        {
          stepIndex: 2,
          type: 'synthesis',
          toolName: null,
          durationMs: 640,
          confidenceScore: 0.98,
          succeeded: true
        }
      ]
    }
  }
];

export const DEFAULT_SAMPLE_JSON = JSON.stringify(SAMPLE_PRESETS[0].data, null, 2);
