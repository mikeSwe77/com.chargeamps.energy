'use strict';

import Homey from 'homey';
import { ChargeAmpsAPI, AuthenticationError, ApiError } from './api';

const POLL_INTERVAL_MS = 30_000;

module.exports = class AuraDevice extends Homey.Device {

  private timer: NodeJS.Timeout | null = null;
  private lastPollAt: number | null = null;

  async onInit() {
    this.log(`AuraDevice ${this.getName()} initializing`);
    await this.poll();
    this.timer = setInterval(() => this.poll(), POLL_INTERVAL_MS);
  }

  async onDeleted() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async onSettings({ newSettings }: { oldSettings: any; newSettings: any; changedKeys: string[] }) {
    // Restart polling with new credentials
    if (this.timer) clearInterval(this.timer);
    this.lastPollAt = null;
    await this.poll();
    this.timer = setInterval(() => this.poll(), POLL_INTERVAL_MS);
  }

  private async poll() {
    const { email, password, apiKey } = this.getSettings();
    const { chargePointId, connectorId } = this.getData() as { chargePointId: string; connectorId: number };

    const api = new ChargeAmpsAPI(email, password, apiKey);

    try {
      const statuses = await api.getConnectorStatuses(chargePointId);
      const connector = statuses.find(c => c.connectorId === connectorId);
      if (!connector) {
        this.log(`Connector ${connectorId} not found in status response`);
        return;
      }

      const watts = Math.round(
        (connector.measurements ?? []).reduce((sum, m) => sum + (m.voltage ?? 0) * (m.current ?? 0), 0),
      );
      await this.setCapabilityValue('measure_power', watts);

      const now = Date.now();
      if (this.lastPollAt !== null && watts > 0) {
        const deltaKwh = (watts / 1000) * ((now - this.lastPollAt) / 3_600_000);
        const prev = (this.getCapabilityValue('meter_power') as number) ?? 0;
        const next = Math.round((prev + deltaKwh) * 1000) / 1000;
        await this.setCapabilityValue('meter_power', next);
      }
      this.lastPollAt = now;

      await this.setAvailable();
    } catch (e) {
      this.lastPollAt = null;
      if (e instanceof AuthenticationError) {
        await this.setUnavailable(this.homey.__(  'error.authentication'));
      } else if (e instanceof ApiError) {
        await this.setUnavailable(this.homey.__('error.api'));
      } else {
        this.error(e);
      }
    }
  }

};
