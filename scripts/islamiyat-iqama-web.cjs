// Preserve the per-prayer iqama sound switch in notification settings.
// Earlier builds removed this row during bundling, so users could not turn
// iqama audio off for an individual prayer even though the scheduler supported it.
module.exports = function preserveIqamaControls(html) {
  const icon = '<div class="setting-label" aria-hidden="true">🕌</div>';
  const marker = html.indexOf(icon);
  const row = '<div class="setting-row" style="border-bottom:none; padding:8px 0;">';
  const next = '<div class="setting-row" style="border-bottom:none; padding:8px 0 4px;">';
  const start = html.lastIndexOf(row, marker);
  const end = html.indexOf(next, marker);
  const controls = marker >= 0 && start >= 0 && end > marker
    ? html.slice(start, end)
    : '';
  if (!controls.includes('id="pn-toggle-${t.key}"') ||
      !controls.includes('togglePrayerNotifSwitch') ||
      !controls.includes('t.iqamaEnabled')) {
    throw new Error('Expected the per-prayer iqama sound switch before the reminder row');
  }

  // Save the actual switch state; if markup is temporarily unavailable, retain
  // the last saved preference instead of silently enabling iqama again.
  const oldSave = 't.iqamaEnabled=!a||a.classList.contains("on")';
  const safeSave = 't.iqamaEnabled=a?a.classList.contains("on"):t.iqamaEnabled!==false';
  if (html.split(oldSave).length === 2) {
    html = html.replace(oldSave, safeSave);
  } else if (html.split(safeSave).length !== 2) {
    throw new Error('Expected exactly one iqama preference save handler');
  }
  return html;
};
