package com.deeni.app;
import org.junit.Test;
import static org.junit.Assert.*;
public class ExactAlarmPolicyTest {
 @Test public void granted(){int[] n={0,0};assertTrue(ExactAlarmPolicy.arm(true,()->n[0]++,()->n[1]++));assertArrayEquals(new int[]{1,0},n);}
 @Test public void denied(){int[] n={0,0};assertFalse(ExactAlarmPolicy.arm(false,()->n[0]++,()->n[1]++));assertArrayEquals(new int[]{0,1},n);}
 @Test public void revoked(){int[] n={0,0};assertFalse(ExactAlarmPolicy.arm(true,()->{n[0]++;throw new SecurityException();},()->n[1]++));assertArrayEquals(new int[]{1,1},n);}
 @Test(expected=IllegalStateException.class) public void failure(){ExactAlarmPolicy.arm(false,()->{},()->{throw new IllegalStateException();});}
}
