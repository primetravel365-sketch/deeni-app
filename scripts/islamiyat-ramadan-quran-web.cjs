// Apply the approved Quran changes to the integrated review bundle.
module.exports = function updateQuranReview(html) {
  const edits = [
  [
    "<head>",
    "<head><style id=\"mushaf-glass-audio\">\n#mushaf-audiolib-options {\n gap:clamp(5px,2vw,10px)!important;\n}\n#mushaf-audiolib-options .option-btn {\n flex:1 1 0;\n min-width:0;\n min-height:48px;\n max-width:140px;\n display:inline-flex;\n align-items:center;\n justify-content:center;\n gap:clamp(3px,1.5vw,8px);\n padding:5px 6px;\n margin:0;\n border:1px solid rgba(255,255,255,.49);\n border-radius:15px;\n color:#f4fff9;\n background:linear-gradient(145deg,rgba(243,255,254,.27),rgba(198,244,235,.11) 47%,rgba(1,33,36,.29)),rgba(8,54,51,.59);\n box-shadow:inset 0 1px rgba(255,255,255,.37),inset 0 -1px rgba(7,33,35,.39),0 6px 12px rgba(5,27,31,.2);\n backdrop-filter:blur(10px) saturate(135%);\n -webkit-backdrop-filter:blur(10px) saturate(135%);\n font-size:clamp(12px,3.4vw,15px);\n line-height:1.2;\n font-weight:800;\n white-space:nowrap;\n transition:background .16s ease, box-shadow .16s ease;\n}\n#mushaf-audiolib-options .glass-audio-icon {\n width:clamp(20px,7vw,27px);\n height:clamp(20px,7vw,27px);\n flex:0 0 auto;\n display:grid;\n place-items:center;\n color:#f2fff9;\n background:linear-gradient(150deg,#f5fffe36,#e5fff112);\n border:1px solid #f5fffe4d;\n border-radius:8px;\n box-shadow:inset 0 1px #fff5;\n}\n#mushaf-audiolib-options svg { width:65%;height:65%; }\n#mushaf-audiolib-options .option-btn.active {\n background:linear-gradient(155deg,#f9e9aef2,#b48838d9);\n color:#152b24;\n border-color:#fff0ba;\n box-shadow:inset 0 1px #fffbd4,0 0 0 2px #fbe3a348,0 5px 15px #30241240;\n}\n#mushaf-audiolib-options .option-btn.active .glass-audio-icon {color:inherit;border-color:#5b452762;background:#fff8da4f;}\n#mushaf-audiolib-options .option-btn:focus-visible {outline:2px solid #fff3be;outline-offset:2px;}\n#mushaf-audiolib-options .option-btn:active {transform:scale(.97);}\n@media (prefers-reduced-motion:reduce){#mushaf-audiolib-options .option-btn{transition:none}}\n\n#mushaf-audiolib-options .option-btn {\n  flex-direction:column;\n  gap:4px;\n  min-height:72px;\n  border:1px solid #c6fff7;\n  background:linear-gradient(155deg,#a6fff090 0%,#458c99a8 40%,#06313ad9 77%);\n  box-shadow:inset 0 2px 1px #ffffff9c,inset 0 -2px 1px #082b44a0,0 5px 10px #0043399c;\n  color:#fff;\n  text-shadow:0 1px 3px #00282f;\n}\n#mushaf-audiolib-options .glass-audio-icon {\n  width:34px;\n  height:34px;\n  background:linear-gradient(145deg,#e5fffa90,#43bad62c);\n  color:#fff;\n  border:1px solid #e1fffb;\n  box-shadow:inset 0 1px 1px #fff,0 3px 6px #06313866;\n}\n#mushaf-audiolib-options svg {width:22px;height:22px;}\n#mushaf-audiolib-options .option-btn.active {\n  background:linear-gradient(145deg,#fff6c9,#e7ba5b);\n  border-color:#fff8d0;\n  color:#302102;\n  text-shadow:none;\n}\n.quran-radio-row {margin-bottom:10px;}\n.quran-radio-row .reciter-name {min-width:0;overflow-wrap:anywhere;}\n.quran-radio-row .muezzin-preview-btn {flex-shrink:0;}\n.quran-radio-label {\n  display:inline-block;\n  border-radius:8px;\n  background:#143e43;\n  color:#e2fffb;\n  border:1px solid #69a7a8;\n  padding:2px 7px;\n  margin-inline-start:4px;\n  vertical-align:middle;\n  font-size:11px;\n  line-height:1.45;\n}\n\n.ramadan-locked-tile {cursor:default;}\n.ramadan-locked-tile .ramadan-locked-days {\n  display:inline-block; padding:1px 8px; border:1px solid #eed298;\n  border-radius:8px; background:#fff2d4; color:#44250f;\n  font-weight:900; animation:ramadan-days-glow 1.8s ease-in-out infinite alternate;\n}\n@keyframes ramadan-days-glow {\n  to {background:#f9dca1;box-shadow:0 0 10px #eac480b0;}\n}\n@media (prefers-reduced-motion:reduce) {\n  .ramadan-locked-tile .ramadan-locked-days {animation:none;}\n}\n</style>"
  ],
  [
    "function activate(t){",
    "function activate(t){if([\"library\",\"library-detail\",\"scholar-video\",\"audio-library\"].includes(t))return;"
  ],
  [
    "document.getElementById('ramadan-days').textContent=new Intl.NumberFormat('ar').format(Math.max(0,days));",
    "const formatted = new Intl.NumberFormat('ar').format(Math.max(0,days));\n document.getElementById('ramadan-days').textContent = formatted;\n document.querySelectorAll('.ramadan-locked-days').forEach(badge => {\n   const label = days > 0 ? formatted + ' يوم' : 'رمضان ١٤٤٨';\n   if (badge.textContent !== label) badge.textContent = label;\n });"
  ],
  [
    "refresh();setInterval(refresh,1000);document.addEventListener(\"visibilitychange\",refresh);})();</script>",
    "refresh();setInterval(refresh,15000);document.addEventListener(\"visibilitychange\",refresh);})();</script>"
  ],
  [
    "<div class=\"chip sel\" tabindex=\"0\" onclick=\"setRecitationStyle('murattal', this)\">مرتّل</div>",
    "<div class=\"chip sel\" tabindex=\"0\" onclick=\"setRecitationStyle('murattal', this)\">مرتّل</div>\n            <button type=\"button\" class=\"chip\" onclick=\"setRecitationStyle('muallim', this)\">معلّم</button>\n            <button type=\"button\" class=\"chip\" onclick=\"setRecitationStyle('warsh', this)\">ورش عن نافع</button>"
  ],
  [
    "mujawwad:\"Husary_128kbps_Mujawwad\"}",
    "mujawwad:\"Husary_128kbps_Mujawwad\",muallim:\"Husary_Muallim_128kbps\",warsh:\"https://server13.mp3quran.net/husr/Rewayat-Warsh-A-n-Nafi/\"}"
  ],
  [
    "mujawwad:\"Minshawy_Mujawwad_64kbps\"}",
    "mujawwad:\"Minshawy_Mujawwad_64kbps\",muallim:\"Minshawy_Teacher_128kbps\"},\"الشيخ عمر القزابري\":{warsh:\"https://server9.mp3quran.net/omar_warsh/\"}"
  ],
  [
    "RECITATION_STYLE_LABELS={mujawwad:\"مجوّد\",murattal:\"مرتّل\",",
    "RECITATION_STYLE_LABELS={mujawwad:\"مجوّد\",murattal:\"مرتّل\",muallim:\"معلّم\",warsh:\"ورش عن نافع\","
  ],
  [
    "const a=RECITER_AUDIO_FOLDERS[selectedReciter];if(a){let i=a[selectedRecitationStyle];",
    "const a=RECITER_AUDIO_FOLDERS[selectedReciter];\nif(selectedRecitationStyle===\"warsh\" && a?.warsh) {\n  mushafReturnScreen=\"quran\";\n  document.getElementById(\"mushaf-header-title\").textContent=\"سورة \"+e[1];\n  await openAudioLibWholeSurahPlayback({reciterName:selectedReciter+\" · ورش عن نافع\",server:a.warsh,withoutAyahFollow:true},t,e);\n  return;\n}\nif(a){let i=a[selectedRecitationStyle];"
  ],
  [
    "if(updateAudioLibWholeUI(),!t.audioEl.duration||!mushafAyahsOnPage.length)return;",
    "if(updateAudioLibWholeUI(),t.reciterObj.withoutAyahFollow||!t.audioEl.duration||!mushafAyahsOnPage.length)return;"
  ],
  [
    "playCurrentAyah()}let ayahErrorFallbackTried",
    "showMushafAudioOptions(false,true,\"تحميل الآية\");playCurrentAyah()}let ayahErrorFallbackTried"
  ],
  [
    "if(!playback||!document.getElementById(\"mushaf-reader\").classList.contains(\"active\"))return;",
    "if(!playback||!document.getElementById(\"mushaf-reader\").classList.contains(\"active\"))return;if(selectedRecitationStyle===\"muallim\") {hideLoadingIndicator();showToast(\"تعذّر تشغيل تسجيل المصحف المعلّم\");return;}"
  ],
  [
    "if(t.idx>=t.ayahCount){const e=t.surahNum+1;",
    "if(t.idx>=t.ayahCount){if(t.repeat){t.idx=1;return playCurrentAyah()}if(t.autoNext===false){t.playing=false;return updateSurahAudioUI()}const e=t.surahNum+1;"
  ],
  [
    "if(s){s.style.display=\"flex\";const t=document.getElementById(\"audiolib-repeat-btn\");t&&t.classList.remove(\"active\");const e=document.getElementById(\"audiolib-autonext-btn\");e&&e.classList.remove(\"active\")}updateAudioLibWholeUI()",
    "if(s)showMushafAudioOptions(false,true,\"تحميل السورة\");updateAudioLibWholeUI()"
  ],
  [
    "function toggleAudioLibWholeRepeat(t){const e=audioLibWholeState;",
    "function showMushafAudioOptions(repeat,autoNext,downloadLabel) {\n  const options=document.getElementById(\"mushaf-audiolib-options\");\n  options.style.display=\"flex\";\n  options.querySelector(\"#audiolib-repeat-btn\").classList.toggle(\"active\",repeat);\n  options.querySelector(\"#audiolib-autonext-btn\").classList.toggle(\"active\",autoNext);\n  options.querySelector(\"button:last-child span:last-child\").textContent=downloadLabel;\n}\nfunction toggleAudioLibWholeRepeat(t){const e=audioLibWholeState||surahAudioState;"
  ],
  [
    "function toggleAudioLibWholeAutoNext(t){const e=audioLibWholeState;e&&(e.autoNext=!e.autoNext,",
    "function toggleAudioLibWholeAutoNext(t){const e=audioLibWholeState||surahAudioState;e&&(e.autoNext=e.autoNext===false,"
  ],
  [
    "function downloadAudioLibWholeSurah(){const t=audioLibWholeState;",
    "function downloadAudioLibWholeSurah(){\n  const ayah=surahAudioState;\n  if(!audioLibWholeState && ayah?.audioEl.src) {\n    const link=document.createElement(\"a\");\n    link.href=ayah.audioEl.src;\n    link.download=`ayah-${ayah.surahNum}-${ayah.idx}.mp3`;\n    link.target=\"_blank\";\n    link.rel=\"noopener\";\n    link.click();\n    return;\n  }\n  const t=audioLibWholeState;"
  ],
  [
    "surahAudioState=null,[\"surah-audio-bar\",",
    "surahAudioState=null,[\"mushaf-audiolib-options\",\"surah-audio-bar\","
  ]
];
  for (const [before, after] of edits) {
    if (!html.includes(before)) throw new Error("Missing Quran review anchor: " + before.slice(0, 90));
    html = html.replace(before, () => after);
  }
  const lockedTile = '<div class="quick-item ramadan-locked-tile" role="group" aria-label="رمضان يجمعنا، مغلق مؤقتًا"><div class="quick-icon" aria-hidden="true">🔒</div><span>رمضان يجمعنا</span><span class="ramadan-locked-days" title="موعد تقديري يخضع لرؤية الهلال"></span></div>';
  const libraryTiles = /<div class="quick-item" tabindex="0" role="button" onclick="goTab\('library'\)"><div class="quick-icon">🎧<\/div><span>المكتبة القرآنية<\/span><\/div>/g;
  if ([...html.matchAll(libraryTiles)].length !== 2) throw new Error("Expected the two Quran library shortcuts");
  html = html.replace(libraryTiles, () => lockedTile);
  const approvedButtons = ["<button type=\"button\" class=\"option-btn\" id=\"audiolib-repeat-btn\" onclick=\"toggleAudioLibWholeRepeat(this)\"><span class=\"glass-audio-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3\"/></svg></span><span>تكرار</span></button>", "<button type=\"button\" class=\"option-btn\" id=\"audiolib-autonext-btn\" onclick=\"toggleAudioLibWholeAutoNext(this)\"><span class=\"glass-audio-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m4 5 7 7-7 7zM12 5l7 7-7 7zM21 5v14\"/></svg></span><span>تلقائي</span></button>", "<button type=\"button\" class=\"option-btn\" onclick=\"downloadAudioLibWholeSurah()\"><span class=\"glass-audio-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" width=\"24\" height=\"24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5\"/></svg></span><span>تحميل</span></button>"];
  const oldLabels = ["🔁 تكرار", "⏭️ تلقائي", "⬇️ تحميل"];
  for (const [index, label] of oldLabels.entries()) {
    const button = new RegExp('<button type="button" class="option-btn"[^>]*>' + label + '</button>');
    if (!button.test(html)) throw new Error("Missing Mushaf control: " + label);
    html = html.replace(button, () => approvedButtons[index]);
  }
  const descriptions = {"30": ["عبدالباسط عبدالصمد", "مجوّد"], "31": ["عبدالباسط عبدالصمد", "مرتل · ورش عن نافع"], "32": ["عبدالباسط عبدالصمد", "مرتل · حفص عن عاصم"], "39": ["عبدالرشيد صوفي", "خلف عن حمزة"], "40": ["عبدالرشيد صوفي", "السوسي عن أبي عمرو"], "46": ["علي بن عبدالرحمن الحذيفي", "حفص عن عاصم"], "47": ["علي بن عبدالرحمن الحذيفي", "قالون عن نافع"], "66": ["محمد أيوب", "البث الأساسي"], "69": ["محمد صديق المنشاوي", "مرتل"], "70": ["محمد صديق المنشاوي", "مجوّد"], "71": ["محمد عبدالكريم", "البث الأساسي"], "72": ["محمد عبدالحكيم سعيد العبدالله", "البزي عن ابن كثير"], "73": ["محمد عبدالحكيم سعيد العبدالله", "الدوري"], "74": ["محمود خليل الحصري", "البث الأساسي"], "75": ["محمود خليل الحصري", "مجوّد"], "76": ["محمود خليل الحصري", "ورش عن نافع"], "77": ["محمود علي البنا", "البث الأساسي"], "78": ["محمود علي البنا", "مجوّد"], "83": ["مفتاح السلطني", "الدوري عن أبي عمرو"], "92": ["مفتاح السلطني", "الدوري · بث آخر"], "94": ["مفتاح السلطني", "البث الأساسي"], "96": ["مفتاح السلطني", "ابن ذكوان عن ابن عامر"], "105": ["محمد عبدالكريم", "ورش عن نافع · طريق الأصبهاني"], "261": ["محمد أيوب", "قراءة مميزة"]};
  html = html.replace(/MP3QURAN_RADIOS\s*=\s*\[.*?\]/, catalog =>
    catalog.replace(/\{id:(\d+),name:"[^"]+",url:"([^"]+)"\}/g, (station, id, url) => {
      const entry = descriptions[id];
      if (!entry) return station;
      const [name, label] = entry;
      return JSON.stringify({id:Number(id),name,url,label});
    }));
  const start = html.indexOf("function renderMp3quranRadios()");
  const end = html.indexOf("function toggleMp3quranRadio", start);
  if (start < 0 || end < 0) throw new Error("Missing radio renderer");
  html = html.slice(0, start) + "function quranRadioDescription(station) {\n  return MP3QURAN_RADIOS.find(item => item.label &&\n    item.url.split(\"/\").pop() === station.url.split(\"/\").pop());\n}\nfunction renderMp3quranRadios() {\n  const list = document.getElementById(\"scholar-list\");\n  if (!list) return;\n  const query = mp3quranRadioFilter.trim();\n  const stations = MP3QURAN_RADIOS.filter(station =>\n    !query || (station.name + \" \" + (station.label || \"\")).includes(query));\n  list.innerHTML = stations.length ? stations.map(station => {\n    const playing = mp3quranPlayingId === station.id;\n    const title = station.label ? station.name + \"، \" + station.label : station.name;\n    return `<div class=\"reciter-item quran-radio-row\">\n      <div class=\"reciter-avatar\" aria-hidden=\"true\">📻</div>\n      <div class=\"reciter-name\">${station.name}${station.label ? ` <span class=\"quran-radio-label\">${station.label}</span>` : \"\"}</div>\n      <button type=\"button\" class=\"muezzin-preview-btn ${playing ? \"playing\" : \"\"}\" aria-label=\"${playing ? \"إيقاف\" : \"تشغيل\"} ${title}\" onclick=\"toggleMp3quranRadio(${station.id})\">${playing ? \"⏸\" : \"▶\"}</button>\n    </div>`;\n  }).join(\"\") : '<div class=\"card\" style=\"text-align:center; margin-top:12px\">لا توجد نتائج مطابقة</div>';\n}\n" + html.slice(end);
  return html.replaceAll("const opt=div('option',x.name);opt.value",
    "const station=quranRadioDescription(x);const opt=div('option',station?station.name+' — '+station.label:x.name);opt.value");
};
