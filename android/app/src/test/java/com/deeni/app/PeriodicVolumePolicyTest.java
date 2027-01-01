package com.deeni.app;

import org.junit.Test;
import static org.junit.Assert.*;

public class PeriodicVolumePolicyTest {
    @Test public void defaultAndMediaNeverStopOnChanges(){
        assertTrue(PeriodicVolumePolicy.valid(PeriodicVolumePolicy.NOTIFICATION));
        assertFalse(PeriodicVolumePolicy.usesMedia(PeriodicVolumePolicy.NOTIFICATION));
        assertTrue(PeriodicVolumePolicy.usesMedia(PeriodicVolumePolicy.MEDIA));
        assertFalse(PeriodicVolumePolicy.shouldStop(PeriodicVolumePolicy.MEDIA,5,4));
        assertFalse(PeriodicVolumePolicy.shouldStop(PeriodicVolumePolicy.NOTIFICATION,5,4));
    }
    @Test public void optionalStopRequiresRealVolumeChange(){
        String mode=PeriodicVolumePolicy.STOP;
        assertTrue(PeriodicVolumePolicy.usesMedia(mode));
        assertTrue(PeriodicVolumePolicy.shouldStop(mode,5,4));
        assertTrue(PeriodicVolumePolicy.shouldStop(mode,4,5));
        assertFalse(PeriodicVolumePolicy.shouldStop(mode,5,5));
        assertFalse(PeriodicVolumePolicy.shouldStop(mode,-1,5));
        assertFalse(PeriodicVolumePolicy.shouldStop(mode,5,-1));
        assertFalse(PeriodicVolumePolicy.valid("other"));
    }
}
