# ChargeAmps Energy for Homey

Monitors ChargeAmps Aura EV charger energy consumption in the Homey Energy Dashboard.

## Requirements

- Homey Pro ≥ 12.4.0
- ChargeAmps Aura charger
- ChargeAmps account (email + password)
- ChargeAmps API key — request from [support@chargeamps.com](mailto:support@chargeamps.com)

## Setup

1. Install the app: `homey app install`
2. Add device → ChargeAmps Energy → ChargeAmps Aura
3. Enter your email, password, and API key
4. Select the connector(s) to add — both connectors are listed separately

## How it works

Polls the ChargeAmps API every 30 seconds.

- **measure_power** — instantaneous power in Watts, calculated as the sum of voltage × current across all active phases
- **meter_power** — cumulative energy in kWh, accumulated while power > 0; persists across Homey restarts

## Development

```bash
npm install
homey app validate
homey app install
```
