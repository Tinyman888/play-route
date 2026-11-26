import { defineConfig } from '@playwright/test';

const external = process.env.PLAY_ROUTE_LAB_URL;
export default defineConfig({
  testDir:'./tests',
  testMatch:'**/*.spec.ts',
  workers:1,
  timeout:20000,
  use:{baseURL:external||'http://127.0.0.1:4341',channel:'chrome',viewport:{width:1440,height:900},trace:'retain-on-failure'},
  reporter:[['list'],['json',{outputFile:'test-results/lab-browser.json'}]],
  webServer:external ? undefined : {command:'npm run preview',url:'http://127.0.0.1:4341/__play-route-motion-lab',reuseExistingServer:true},
});
