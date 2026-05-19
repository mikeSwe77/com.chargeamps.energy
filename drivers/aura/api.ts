'use strict';

export interface ConnectorStatus {
  connectorId: number;
  status: string;
  measurements: { phase: string; current: number; voltage: number }[];
}

export interface ChargePoint {
  id: string;
  name: string;
}

export class AuthenticationError extends Error {}
export class ApiError extends Error {}

export class ChargeAmpsAPI {
  private readonly BASE = 'https://eapi.charge.space';
  private token: string | null = null;
  private tokenExpiresAt = 0;

  constructor(
    private email: string,
    private password: string,
    private apiKey: string,
  ) {}

  private async ensureToken(): Promise<void> {
    if (this.token && Date.now() / 1000 < this.tokenExpiresAt - 60) return;

    const res = await fetch(`${this.BASE}/api/v5/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apiKey: this.apiKey },
      body: JSON.stringify({ email: this.email, password: this.password }),
    });

    if (res.status === 401 || res.status === 403) throw new AuthenticationError('Invalid credentials or API key');
    if (!res.ok) throw new ApiError(`Login failed: ${res.status}`);

    const data = await res.json() as { token: string };
    this.token = data.token;
    const payload = JSON.parse(Buffer.from(this.token.split('.')[1], 'base64').toString());
    this.tokenExpiresAt = payload.exp;
  }

  private get authHeader(): Record<string, string> {
    return { Authorization: `Bearer ${this.token}` };
  }

  async getOwnedChargePoints(): Promise<ChargePoint[]> {
    await this.ensureToken();
    const res = await fetch(`${this.BASE}/api/v5/chargepoints/owned`, { headers: this.authHeader });
    if (!res.ok) throw new ApiError(`Failed to fetch chargepoints: ${res.status}`);
    return (await res.json() as any[]).map(cp => ({ id: cp.id, name: cp.name }));
  }

  async getConnectorStatuses(chargePointId: string): Promise<ConnectorStatus[]> {
    await this.ensureToken();
    const res = await fetch(`${this.BASE}/api/v5/chargepoints/${chargePointId}/status`, { headers: this.authHeader });
    if (!res.ok) throw new ApiError(`Failed to fetch status: ${res.status}`);
    const data = await res.json() as { connectorStatuses?: ConnectorStatus[] };
    return data.connectorStatuses ?? [];
  }
}
