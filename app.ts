'use strict';

import Homey from 'homey';

module.exports = class ChargeAmpsApp extends Homey.App {
  async onInit() {
    this.log('ChargeAmps Energy started');
  }
};
