package com.deeni.app;
import org.junit.Test;
import static org.junit.Assert.*;
public class PrayerPlaybackStopTest {
    @Test public void matchingOccurrenceOnly() {
        assertTrue(PrayerPlaybackStop.matches("iqama_fajr", 1234L, "iqama_fajr", 1234L));
        assertFalse(PrayerPlaybackStop.matches("iqama_fajr", 1234L, "fajr", 1234L));
        assertFalse(PrayerPlaybackStop.matches("iqama_fajr", 1234L, "iqama_fajr", 1235L));
        assertFalse(PrayerPlaybackStop.matches(null, 0L, "iqama_fajr", 0L));
    }
    @Test public void onlyIqamaCanBeStoppedFromDedicatedControl() {
        assertTrue(PrayerPlaybackStop.isIqama("iqama_isha"));
        assertFalse(PrayerPlaybackStop.isIqama("isha"));
        assertFalse(PrayerPlaybackStop.isIqama("reminder_isha"));
        assertEquals("iqama_fajr", PrayerPlaybackStop.keyForLocalId(300));
        assertEquals("iqama_isha", PrayerPlaybackStop.keyForLocalId(305));
        assertNull(PrayerPlaybackStop.keyForLocalId(301));
        assertNull(PrayerPlaybackStop.keyForLocalId(350));
        assertNull(PrayerPlaybackStop.keyForLocalId(200));
    }
}
