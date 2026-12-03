// Leave the location unknown until Android or the browser returns a permitted GPS fix.
module.exports = function removeDefaultLocation(html) {
  const edits = [
  [
    "id=\"pill-date-city\" tabindex=\"0\" role=\"button\" aria-label=\"تحديد موقعك الحالي لمواقيت صلاة دقيقة\" onclick=\"useMyLocation()\">📍 أبوظبي",
    "id=\"pill-date-city\" tabindex=\"0\" role=\"button\" aria-label=\"تحديد موقعك الحالي لمواقيت صلاة دقيقة\" onclick=\"useMyLocation()\">📍"
  ],
  [
    "id=\"ring-sub-country\">الإمارات العربية المتحدة",
    "id=\"ring-sub-country\">"
  ],
  [
    "id=\"ring-sub-city\">📍 أبوظبي - مدينة ليوا (تقديرية)",
    "id=\"ring-sub-city\">"
  ],
  [
    "id=\"country-filter-chip\">🇦🇪 الإمارات (تقديرية) — تحديد الموقع",
    "id=\"country-filter-chip\">تحديد الموقع"
  ],
  [
    "id=\"qibla-deg\">٢٦٠٫٠°",
    "id=\"qibla-deg\">—"
  ],
  [
    "id=\"qibla-distance\">١,٥٢٧ كم",
    "id=\"qibla-distance\">—"
  ],
  [
    "if(!userCoords)return void(a&&(a.textContent=\"الاتجاه والمسافة الآن تقديريان (أبوظبي) — اضغط هنا لحساب اتجاه القبلة الدقيق من موقعك الفعلي\"));",
    "if(!userCoords)return void(a&&(a.textContent=\"حدّد موقعك لحساب اتجاه القبلة والمسافة\"));"
  ],
  [
    "let userCoords=null;try{const t=localStorage.getItem(\"deeni_user_coords\");if(t){const e=JSON.parse(t);e&&\"number\"==typeof e.lat&&\"number\"==typeof e.lon&&(userCoords=e)}}catch(t){}function saveUserCoords",
    "let userCoords=null;function saveUserCoords"
  ],
  [
    "bootstrapApp(),userCoords&&reverseGeocodeAndFetchTimes(),trySilentLocation()",
    "bootstrapApp(),trySilentLocation()"
  ],
  [
    "const i=userCoords?userCoords.lat:24.4539,n=userCoords?userCoords.lon:54.3773;e.textContent=userCoords?\"📍 موقعك الحالي (GPS)\":\"📍 أبوظبي (تقديري — حدّد موقعك من الرئيسية لدقة أعلى)\",",
    "if(!userCoords){e.textContent=\"\";a.innerHTML='<tr><td colspan=\"6\" style=\"padding:16px; text-align:center;\">حدّد موقعك من الرئيسية لعرض المواقيت الشهرية</td></tr>';return;}const {lat:i,lon:n}=userCoords;e.textContent=\"📍 موقعك الحالي (GPS)\";"
  ],
  [
    "saveUserCoords(i),n&&reverseGeocodeAndFetchTimes()}else if(navigator.permissions",
    "saveUserCoords(i),n&&(showCurrentStreetAddress(i),reverseGeocodeAndFetchTimes())}else if(navigator.permissions"
  ],
  [
    "saveUserCoords(e),a&&reverseGeocodeAndFetchTimes()},()=>{}",
    "saveUserCoords(e),a&&(showCurrentStreetAddress(e),reverseGeocodeAndFetchTimes())},()=>{}"
  ],
  [
    "async function reverseGeocodeAndFetchTimes(){if(userCoords){try{",
    "async function reverseGeocodeAndFetchTimes(){if(userCoords){const {lat,lon}=userCoords;try{"
  ],
  [
    "(l||d)&&updateLocationUI(l,d)",
    "(l||d)&&userCoords?.lat===lat&&userCoords?.lon===lon&&updateLocationUI(l,d)"
  ],
  [
    "o&&e&&(o.textContent=e);const s=document.getElementById(\"country-filter-chip\")",
    "o&&(o.textContent=e||\"\");const s=document.getElementById(\"country-filter-chip\")"
  ]
];
  for (const [before, after] of edits) {
    if (html.split(before).length !== 2) throw new Error('Expected one location entry: '+before);
    html = html.replace(before, () => after);
  }
  const replaceSection = (start, end, replacement) => {
    const from = html.indexOf(start);
    const to = html.indexOf(end, from + start.length);
    if (from < 0 || to < 0) throw new Error('Missing location function: ' + start);
    html = html.slice(0, from) + replacement + '\n' + html.slice(to);
  };
  replaceSection('async function useMyLocation()', 'async function reverseGeocodeAndFetchTimes()', "let locationFixRequest=0, manualLocationPending=false;\nfunction locationProvider(){\n return window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins?.Geolocation:null;\n}\nasync function readFreshLocation(provider){\n const options={enableHighAccuracy:true,maximumAge:0,timeout:18000};\n let best=null;\n for(let attempt=0;attempt<2;attempt++){\n  try{\n   const fix=provider?await provider.getCurrentPosition(options):await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,options));\n   const {latitude:lat,longitude:lon,accuracy}=fix.coords;\n   if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180||\n      !Number.isFinite(accuracy)||accuracy<=0||!Number.isFinite(fix.timestamp)||\n      Math.abs(Date.now()-fix.timestamp)>30000)continue;\n   if(!best||accuracy<best.accuracy)best={lat,lon,accuracy};\n   if(accuracy<=20)break;\n  }catch(error){if(error.code===1)throw error;}\n }\n return best&&best.accuracy<=150?best:null;\n}\nfunction acceptLocationFix(coords){\n saveUserCoords(coords);\n showCurrentStreetAddress(coords);\n reverseGeocodeAndFetchTimes();\n}\nasync function useMyLocation(){\n const request=++locationFixRequest;\n manualLocationPending=true;\n showToast(\"جارٍ تحديد موقعك الحالي…\");\n try{\n  const provider=locationProvider();\n  if(provider){\n   let permissions=await provider.checkPermissions().catch(()=>null);\n   if(permissions?.location!==\"granted\"&&permissions?.coarseLocation!==\"granted\"){\n    permissions=await provider.requestPermissions();\n   }\n   if(permissions?.location!==\"granted\"&&permissions?.coarseLocation!==\"granted\"){\n    showToast(\"اسمح بالوصول إلى الموقع وفعّل الموقع الدقيق في إعدادات الهاتف\");\n    return;\n   }\n  }\n  const coords=await readFreshLocation(provider);\n  if(request!==locationFixRequest)return;\n  if(!coords){showToast(\"تعذّر تحديد موقع بدقة كافية. فعّل الموقع الدقيق وحاول في مكان مفتوح.\");return;}\n  acceptLocationFix(coords);\n  showToast(coords.accuracy>35?\"تم تحديد موقع تقريبي\":\"تم تحديد موقعك ✓\");\n  return coords;\n }catch(error){\n  if(request===locationFixRequest)showToast(\"تعذّر تحديد موقعك الآن. تحقّق من إذن الموقع وخدمة GPS.\");\n }finally{if(request===locationFixRequest)manualLocationPending=false;}\n}");
  replaceSection('async function trySilentLocation()', 'initLangAndNumeralsUI(),bootstrapApp()', "async function trySilentLocation(){\n if(manualLocationPending)return;\n const request=++locationFixRequest;\n try{\n  const provider=locationProvider();\n  const permissions=provider?await provider.checkPermissions():await navigator.permissions?.query({name:\"geolocation\"});\n  if(provider?permissions?.location!==\"granted\"&&permissions?.coarseLocation!==\"granted\":permissions?.state!==\"granted\")return;\n  const coords=await readFreshLocation(provider);\n  if(!coords||request!==locationFixRequest)return;\n  if(userCoords){\n   const moved=haversineKm(userCoords.lat,userCoords.lon,coords.lat,coords.lon)*1000;\n   if(moved<=Math.max(35,userCoords.accuracy,coords.accuracy) && coords.accuracy>=userCoords.accuracy)return;\n  }\n  acceptLocationFix(coords);\n }catch{}\n}");
  const addressAccuracy = 'return {...address,house:Number.isFinite(accuracy)&&accuracy>0&&accuracy<=20?address.house:null};';
  if (html.split(addressAccuracy).length !== 2) throw new Error('Missing address accuracy check');
  html = html.replace(addressAccuracy, 'return {...address,displayName:null,road:Number.isFinite(accuracy)&&accuracy>0&&accuracy<=35?address.road:null,house:Number.isFinite(accuracy)&&accuracy>0&&accuracy<=20?address.house:null};');
  html = html.replace('const a=t||"—",i=document.getElementById("pill-date-city")','const a=(t||"—")+(userCoords?.accuracy>35?" (تقديري)":""),i=document.getElementById("pill-date-city")');

  const villageName = 'ميت محسن';
  const villageDistrict = 'مركز ميت غمر، محافظة الدقهلية';
  const locationBody = '<div id="location-detail-body"></div>';
  const villageCard = '<details class="card location-reference"><summary>قرية ميت محسن</summary><p class="setting-sub">مركز ميت غمر، محافظة الدقهلية، مصر</p><a class="setting-label" href="https://www.openstreetmap.org/?mlat=30.7422&amp;mlon=31.27362#map=16/30.7422/31.27362" target="_blank" rel="noopener noreferrer">عرض موقع القرية على الخريطة ↗</a></details>';
  const themeAnchor = '<details class="home-theme-choices">';
  if (!html.includes(locationBody) || !html.includes(themeAnchor)) throw new Error('Missing location or background settings');
  html = html.replace(locationBody, () => locationBody + villageCard);
  html = html.replace(themeAnchor + '<summary>خلفية التطبيق</summary>', () => themeAnchor + '<summary>خلفية التطبيق</summary><div class="home-theme-picker">').replace('<option value="gray">رمادي · #E5E7EB</option></select></details>', '<option value="gray">رمادي · #E5E7EB</option></select></div></details>');
  const themeCss = '<style id="location-and-theme-settings">' + [
    '.home-theme-choices,.location-reference{color:var(--text);background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px}',
    '.home-theme-choices summary,.location-reference summary{font-weight:800;cursor:pointer}',
    '.home-theme-choices summary::marker,.location-reference summary::marker{color:var(--gold)}',
    '.home-theme-picker{display:grid;gap:8px;margin-top:12px}',
    '.home-theme-picker label{color:var(--text);font-size:.9rem}',
    '.home-theme-choices .home-theme-picker select{width:100%;min-height:44px;padding:8px 12px;margin:0;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--text);font:inherit}',
    '.home-theme-picker select:focus-visible,.location-reference a:focus-visible{outline:2px solid var(--gold);outline-offset:2px}',
    '.location-reference a{color:var(--green);text-decoration:underline}'
  ].join('\n') + '</style>';
  html = html.replace('</head>', () => themeCss + '</head>');
  const mapAddress = 'const address=parseOsmStyleAddress(result.address||{},result.display_name);';
  if (!html.includes(mapAddress)) throw new Error('Missing reverse-geocoding address mapper');
  html = html.replace(mapAddress, () => mapAddress + '\n' + [
    ' const villageMatch=Object.values(result.address||{}).some(value=>typeof value==="string"&&/^(?:قرية\\s+)?ميت\\s+محسن$|^mit\\s+muhsin$/iu.test(value.trim()));',
    ' if(villageMatch&&Math.abs(lat-30.7422)<.025&&Math.abs(lon-31.27362)<.025){',
    '  address.city=' + JSON.stringify(villageName) + ';',
    '  address.state=' + JSON.stringify(villageDistrict) + ';',
    ' }'
  ].join('\n'));
  html = html.replace('[address.country,address.city,address.area,address.road,address.house', '[address.country,address.city,address.city==="ميت محسن"?address.state:null,address.area===address.city?null:address.area,address.road,address.house');
  html = html.replace('renderLocationDetailScreen(null,true);', 'renderLocationDetailScreen(null,true);\n document.getElementById("location-gps-accuracy").textContent="";');
  html = html.replace('renderLocationDetailScreen(address,false);','renderLocationDetailScreen(address,false);\n const accuracyLabel=document.getElementById("location-gps-accuracy");\n if(accuracyLabel&&request===locationDetailRequest)accuracyLabel.textContent=coords?"هامش خطأ GPS: "+Math.ceil(coords.accuracy)+" متر":"";');
  html = html.replace(locationBody, () => locationBody + '<p id="location-gps-accuracy" class="setting-sub" role="status"></p>');
  return html;
};
