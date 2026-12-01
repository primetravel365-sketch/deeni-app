// Refresh native prayer alarms in place so a failed refresh cannot erase the day.
module.exports = function retainPrayerAlarms(html) {
  const edits = [
  [
    " if(sound)await sound.cancelAllFullAzan();\n if(!adhanNotificationsEnabled)return;",
    " if(!adhanNotificationsEnabled){\n  if(sound)await sound.cancelAllFullAzan();\n  return;\n }"
  ],
  [
    " const problems=[];\n let exactPermissionMissing=false;",
    " const problems=[];\n const voiceUpgrades=[];\n let exactPermissionMissing=false;"
  ],
  [
    "  const iqamaMinutes=Number(p.iqamah);",
    "  else if(sound)await sound.cancelFullPrayerAlarm({key:\"iqama_\"+p.key}).catch(()=>problems.push(\"إقامة \"+p.name));\n  const iqamaMinutes=Number(p.iqamah);"
  ],
  [
    "  if(p.adhanNowEnabled===false)continue;",
    "  if(p.adhanNowEnabled===false){\n   if(sound)await sound.cancelFullPrayerAlarm({key:p.key}).catch(()=>problems.push(p.name));\n   continue;\n  }"
  ],
  [
    "const uri=await ensureRealAzanSoundDownloaded(chosen);if(uri)await sound.scheduleFullAzan({...alarm,soundType:\"real\",source:uri});else await sound.scheduleFullAzan({...alarm,soundType:\"bundled\",source:\"ali_ahmad_mulla_hq\"})",
    "await sound.scheduleFullAzan({...alarm,soundType:\"bundled\",source:\"ali_ahmad_mulla_hq\"});voiceUpgrades.push({alarm,chosen,at:at.getTime()})"
  ],
  [
    " if(pending.length)await notifications.schedule({notifications:pending});",
    " if(pending.length)await notifications.schedule({notifications:pending});\n for(const {alarm,chosen,at} of voiceUpgrades){\n  if(at-Date.now()<120000)continue;\n  const uri=await ensureRealAzanSoundDownloaded(chosen);\n  if(uri && at-Date.now()>=120000 && adhanNotificationsEnabled && selectedMuezzin[alarm.key]===chosen){\n   await sound.scheduleFullAzan({...alarm,soundType:\"real\",source:uri}).catch(()=>{});\n  }\n }"
  ]
];
  for (const [before, after] of edits) {
    if (html.split(before).length !== 2) throw new Error('Expected one prayer refresh block: '+before);
    html = html.replace(before, () => after);
  }
  return html;
};
