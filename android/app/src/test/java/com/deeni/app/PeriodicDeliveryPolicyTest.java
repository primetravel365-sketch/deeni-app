package com.deeni.app;
import org.junit.Test;
import static org.junit.Assert.*;

public class PeriodicDeliveryPolicyTest {
    @Test public void onlyCurrentEnabledOccurrenceCanDeliver(){
        assertTrue(PeriodicDeliveryPolicy.current(5,10,10,1000,1000));
        assertFalse(PeriodicDeliveryPolicy.current(0,10,10,1000,1000));
        assertFalse(PeriodicDeliveryPolicy.current(5,11,10,1000,1000));
        assertFalse(PeriodicDeliveryPolicy.current(5,10,10,1000,301000));
        assertFalse(PeriodicDeliveryPolicy.current(5,10,10,0,0));
    }
    @Test public void oneOccurrenceAfterLongDelayNeverCreatesBacklog(){
        for(int minutes:new int[]{5,10,15,30}){
            long at=1000000L,step=minutes*60000L;
            assertEquals(at+step,PeriodicDeliveryPolicy.following(at,at,minutes));
            assertEquals(at+step,PeriodicDeliveryPolicy.following(at,at+step-1,minutes));
            long delayed=at+step*5;
            assertEquals(delayed+step,PeriodicDeliveryPolicy.following(at,delayed,minutes));
        }
    }
}
