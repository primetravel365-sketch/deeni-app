package com.deeni.app;
import org.junit.Test;
import static org.junit.Assert.*;
public class VolumeStopGateTest {
    @Test public void noOptInOrNoSoundOrUnrelatedKeyPasses(){
        VolumeStopGate g=new VolumeStopGate();
        assertEquals(0,g.decide(24,0,0,false,true));
        assertEquals(0,g.decide(24,1,0,false,true));
        assertEquals(0,g.decide(25,0,0,true,false));
        assertEquals(0,g.decide(25,1,0,true,false));
        assertEquals(0,g.decide(66,0,0,true,true));
        assertEquals(0,g.decide(24,0,1,true,true));
    }
    @Test public void onePressStopsAndConsumesBothEvents(){
        VolumeStopGate g=new VolumeStopGate();
        for(int key:new int[]{24,25,164}){
            assertEquals(2,g.decide(key,0,0,true,true));
            assertEquals(1,g.decide(key,0,1,false,false));
            assertEquals(1,g.decide(key,1,0,false,false));
            assertEquals(0,g.decide(key,0,0,true,false));
            assertEquals(0,g.decide(key,1,0,true,false));
        }
    }
    @Test public void lostReleaseDoesNotSwallowNextPress(){
        VolumeStopGate g=new VolumeStopGate();
        assertEquals(2,g.decide(24,0,0,true,true));
        assertEquals(0,g.decide(24,0,0,true,false));
        assertEquals(0,g.decide(24,1,0,true,false));
    }
}
