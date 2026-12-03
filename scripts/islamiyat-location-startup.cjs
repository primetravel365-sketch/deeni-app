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
  return html;
};
