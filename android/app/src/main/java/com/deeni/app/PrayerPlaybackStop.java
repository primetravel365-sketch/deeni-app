package com.deeni.app;

/** Pure identity rules shared by playback service, bridge, and tests. */
final class PrayerPlaybackStop {
    private PrayerPlaybackStop() {}
    static boolean isIqama(String key) {
        return key != null && key.matches("iqama_(fajr|dhuhr|asr|maghrib|isha)");
    }
    static boolean matches(String activeKey, long activeOccurrence, String requestedKey, long requestedOccurrence) {
        return activeKey != null && activeKey.equals(requestedKey)
                && activeOccurrence > 0L && requestedOccurrence == activeOccurrence;
    }
    static String keyForLocalId(int id) {
        switch (id) {
            case 300: return "iqama_fajr";
            case 302: return "iqama_dhuhr";
            case 303: return "iqama_asr";
            case 304: return "iqama_maghrib";
            case 305: return "iqama_isha";
            default: return null;
        }
    }
}
