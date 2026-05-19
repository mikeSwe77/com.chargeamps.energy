'use strict';

import Homey from 'homey';
import { ChargeAmpsAPI, AuthenticationError } from './api';

module.exports = class AuraDriver extends Homey.Driver {

  async onInit() {
    this.log('AuraDriver initialized');
  }

  async onPair(session: any) {
    let email = '';
    let password = '';
    let apiKey = '';

    session.setHandler('login', async (data: { email: string; password: string; apiKey: string }) => {
      email = data.email;
      password = data.password;
      apiKey = data.apiKey;

      const api = new ChargeAmpsAPI(email, password, apiKey);
      try {
        await api.getOwnedChargePoints();
        return true;
      } catch (e) {
        if (e instanceof AuthenticationError) return false;
        throw e;
      }
    });

    session.setHandler('list_devices', async () => {
      const api = new ChargeAmpsAPI(email, password, apiKey);
      const chargePoints = await api.getOwnedChargePoints();

      const devices: any[] = [];
      for (const cp of chargePoints) {
        const statuses = await api.getConnectorStatuses(cp.id);
        for (const connector of statuses) {
          devices.push({
            name: `${cp.name} — Connector ${connector.connectorId}`,
            data: {
              chargePointId: cp.id,
              connectorId: connector.connectorId,
            },
            settings: {
              email,
              password,
              apiKey,
            },
          });
        }
      }
      return devices;
    });
  }

};
