package com.deeni.app;
import org.junit.Test;
import static org.junit.Assert.*;

public class ScreenStopGateTest {
    @Test public void defaultOffNeverStops() {
        ScreenStopGate g=new ScreenStopGate(true);
        assertFalse(g.update(false,false,true,"off"));
        assertFalse(g.update(true,true,true,"off"));
    }
    @Test public void initiallyLockedIsNotAChange() {
        ScreenStopGate g=new ScreenStopGate(false);
        assertFalse(g.update(false,false,true,"sleep"));
        assertFalse(g.update(true,true,true,"sleep"));
        assertTrue(g.update(false,false,true,"sleep"));
        assertFalse(g.update(false,false,true,"sleep"));
    }
    @Test public void bothTransitionsOptIn() {
        ScreenStopGate g=new ScreenStopGate(false);
        assertTrue(g.update(true,true,true,"change"));
        assertTrue(g.update(false,false,true,"change"));
    }
    @Test public void staleAndExcludedAndClosedEventsIgnored() {
        ScreenStopGate g=new ScreenStopGate(true);
        assertFalse(g.update(false,true,true,"change"));
        assertFalse(g.update(false,false,false,"change"));
        assertFalse(g.update(false,false,true,"change"));
        assertTrue(g.update(true,true,true,"change"));
        g.close();
        assertFalse(g.update(false,false,true,"change"));
    }
    @Test public void unknownModeIsRejected() {
        assertFalse(ScreenStopGate.validMode("unknown"));
        assertFalse(ScreenStopGate.validMode(null));
        assertTrue(ScreenStopGate.validMode("off"));
        assertTrue(ScreenStopGate.validMode("sleep"));
        assertTrue(ScreenStopGate.validMode("change"));
    }
}
