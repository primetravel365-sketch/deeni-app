const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('www/index.html','utf8');
const start=html.indexOf('<script id="isl-exact-v13">'),end=html.indexOf('</script>',start);
assert.ok(start>0&&end>start);
const source=html.slice(html.indexOf('>',start)+1,end);
function element(){return {children:[],dataset:{},style:{},classList:{add(){}},attributes:{},setAttribute(k,v){this.attributes[k]=v},append(...nodes){this.children.push(...nodes)},addEventListener(e,f){this[e]=f}}}
const welcome=element(),settings=element(),events={},root={lang:'ar'};
let allowed=false,requested=0,fail=false,obs;
const context=vm.createContext({document:{documentElement:root,readyState:'complete',hidden:false,querySelector(s){return s.includes('permissions-welcome')?welcome:settings},createElement:element,addEventListener(e,f){events[e]=f}},
  Capacitor:{isNativePlatform:()=>true,Plugins:{BatteryOptim:{async canScheduleExactAlarms(){if(fail)throw Error('unavailable');return {allowed}},async requestExactAlarmPermission(){requested++;allowed=true}}}},
  MutationObserver:class{constructor(f){obs=f}observe(){}},addEventListener(e,f){events[e]=f}});
context.window=context;
vm.runInContext(source,context);
const flush=()=>new Promise(r=>setImmediate(r));
const rows=()=>[welcome,settings].map(h=>{const [copy,button]=h.children[0].children; return {status:copy.children[2],button}});
(async()=>{
 await flush();
 for(const {status,button} of rows()){assert.equal(status.dataset.state,'denied');assert.equal(status.textContent,'✗ المنبهات الدقيقة غير مفعّلة');assert.equal(button.hidden,false);assert.equal(button.disabled,false);assert.equal(button.textContent,'منح الصلاحية')}
 await rows()[0].button.click();await flush();
 assert.equal(requested,1,'only explicit click opens native settings');
 for(const {status,button} of rows()){assert.equal(status.dataset.state,'granted');assert.equal(status.textContent,'✓ المنبهات الدقيقة مفعّلة');assert.equal(button.hidden,true)}
 allowed=false;events.focus();await flush();assert.equal(rows()[0].status.dataset.state,'denied');
 root.lang='en';obs();assert.equal(rows()[1].status.textContent,'✗ Exact alarms disabled');
 fail=true;events.visibilitychange();await flush();assert.equal(rows()[1].status.dataset.state,'unknown');assert.equal(rows()[1].status.textContent,'Unable to check permission');
 for(const key of ['ar','en','ur','fa','ku','ru','id','ms','hi','tr','ps','prs']){
  root.lang=key;obs();assert.ok(rows()[0].status.textContent.length>3);assert.ok(rows()[0].button.textContent.length>1);
 }
 assert.match(html,/isl-exact-status\[data-state="granted"\]\{color:#136c38;background:#e2f6e7\}/);
 assert.match(html,/isl-exact-status\[data-state="denied"\]\{color:#a32126;background:#fde9e9\}/);
 console.log('PASS V15 exact status on welcome and settings: real denied/granted/unknown states, return refresh, localization, actual native request and color');
})().catch(e=>{console.error(e);process.exitCode=1});
