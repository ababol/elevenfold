// How the worker runs at Cloudflare, for its command line cf.
import {bindings, defineConfig, triggers} from 'cf/config';

export default defineConfig({
  worker: {
    name: 'elevenfold-relay', entrypoint: 'worker.js', compatibilityDate: '2026-12-01', workersDev: true,
    triggers: [triggers.scheduled({schedule: '*/5 * * * *'})],
    env: {
      STOP_GB: bindings.json(900), // Cloudflare charges above 1,000 GB in a month
      ONE_KEY_GB: bindings.json(2), // a game for two sends about 0.05 GB in an hour
      PER_HOME: bindings.rateLimit({namespace: '1101', simple: {limit: 10, period: 60}}),
    },
  },
});
