import http from 'k6/http';
import exec from 'k6/execution';
import { Trend, Counter } from 'k6/metrics';

const rates = RATES_JSON;
const bins = rates.slice(1).map((_,i) => ({
  latency: new Trend('latency_'+i), count: new Counter('requests_'+i),
  errors: new Counter('errors_'+i)
}));
export const options = {
  noConnectionReuse: true,
  scenarios: { traffic: {
    executor: 'ramping-arrival-rate', startRate: rates[0], timeUnit:'1s',
    stages: [{duration:'60s',target:rates[0]},
      ...rates.slice(1).map(target => ({duration:'30s',target})),
      {duration:'10s',target:rates[rates.length-1]}],
    preAllocatedVUs: 40, maxVUs: 100
  }}
};
export default function () {
  const start = exec.scenario.startTime;
  if (exec.scenario.iterationInTest === 0) console.log('START_MS='+start);
  const i = Math.floor((Date.now()-start-60000)/30000);
  const res = http.get('http://kuberl-api/work',{timeout:'3s'});
  if (bins[i]) {
    bins[i].latency.add(res.timings.duration);
    bins[i].count.add(1);
    bins[i].errors.add(res.status === 200 ? 0 : 1);
  }
}
export function handleSummary(data) {
  const m = data.metrics;
  const result = {
    requests:m.http_reqs.values.count, failed:m.http_req_failed.values.passes,
    dropped:m.dropped_iterations ? m.dropped_iterations.values.count : 0,
    windows:bins.map((_,i)=>({step:i+1,requests:m['requests_'+i].values.count,
      failed:m['errors_'+i].values.count,p95_ms:m['latency_'+i].values['p(95)']}))
  };
  return {stdout:JSON.stringify(result)+'\n'};
}
