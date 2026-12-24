package com.deeni.app;

import java.util.HashSet;
import java.util.Set;

/** No event data is persisted. Retain only the currently consumed volume-key pairs. */
final class VolumeStopGate {
    static final int PASS=0, CONSUME=1, STOP_AND_CONSUME=2;
    private final Set<Integer> captured=new HashSet<>();
    int decide(int key,int action,int repeat,boolean enabled,boolean ownAudio){
        if(key!=24&&key!=25&&key!=164)return PASS;
        if(action==1)return captured.remove(key)?CONSUME:PASS;
        if(action!=0)return PASS;
        if(captured.contains(key)){
            if(repeat>0)return CONSUME;
            // A missing key-up must not capture the next unrelated press.
            captured.remove(key);
        }
        if(repeat!=0||!enabled||!ownAudio)return PASS;
        captured.add(key);
        return STOP_AND_CONSUME;
    }
    void clear(){captured.clear();}
}
