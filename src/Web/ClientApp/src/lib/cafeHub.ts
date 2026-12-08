import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import api from './api';

function getSignalRUrl(): string {
  const baseURL = api.defaults.baseURL || '';
  const backendOrigin = baseURL.endsWith('/api') ? baseURL.slice(0, -4) : baseURL;
  return `${backendOrigin}/hubs/cafeHub`;
}

function getLogLevel(): LogLevel {
  return import.meta.env.PROD ? LogLevel.Warning : LogLevel.Information;
}

let sharedConnection: HubConnection | null = null;
let startPromise: Promise<HubConnection> | null = null;

/**
 * Returns a shared, lazily-initialized SignalR HubConnection for customer actions.
 * Concurrent calls while starting share the same in-flight promise.
 */
export async function getHub(): Promise<HubConnection> {
  if (!sharedConnection) {
    sharedConnection = new HubConnectionBuilder()
      .withUrl(getSignalRUrl())
      .configureLogging(getLogLevel())
      .withAutomaticReconnect()
      .build();
  }

  if (sharedConnection.state === HubConnectionState.Connected) {
    return sharedConnection;
  }

  if (startPromise) {
    return startPromise;
  }

  const conn = sharedConnection;
  startPromise = (async () => {
    try {
      if (conn.state === HubConnectionState.Disconnected) {
        await conn.start();
      }
      return conn;
    } finally {
      startPromise = null;
    }
  })();

  return startPromise;
}

/**
 * Creates a dedicated authenticated HubConnection (used by the Admin RealtimeProvider).
 */
export function createAuthenticatedHubConnection(
  accessTokenFactory: () => string
): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(getSignalRUrl(), { accessTokenFactory })
    .configureLogging(getLogLevel())
    .withAutomaticReconnect()
    .build();
}
