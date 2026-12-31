import http from 'k6/http'
export const options={
 noConnectionReuse:true,
 scenarios:{window:{executor:'constant-arrival-rate',rate:Number(__ENV.RATE),timeUnit:'1s',duration:'4s',preAllocatedVUs:80,maxVUs:130,gracefulStop:'4s'}},
 summaryTrendStats:['p(95)']
}
export default function(){http.get(__ENV.URL,{timeout:'3s'})}
export function handleSummary(data){
 const m=data.metrics
 return {stdout:JSON.stringify({p:m.http_req_duration.values['p(95)'],errors:m.http_req_failed.values.passes,dropped:m.dropped_iterations?.values.count||0,requests:m.http_reqs.values.count})}
}
