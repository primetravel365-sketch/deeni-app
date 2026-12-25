package com.deeni.app;

/** Pure policy for screen-state changes only. Never claims to observe a power-key press. */
final class ScreenStopGate {
    static final String OFF="off", SLEEP="sleep", CHANGE="change";
    enum Kind { ADHAN, IQAMA, REMINDER }
    private boolean interactive;
    private boolean closed;
    ScreenStopGate(boolean initialInteractive){interactive=initialInteractive;}
    static boolean validMode(String mode){return OFF.equals(mode)||SLEEP.equals(mode)||CHANGE.equals(mode);}
    boolean update(boolean observedInteractive, boolean liveInteractive, boolean inScope, String mode){
        if(closed||observedInteractive!=liveInteractive||interactive==observedInteractive)return false;
        interactive=observedInteractive;
        return inScope&&(CHANGE.equals(mode)||(SLEEP.equals(mode)&&!observedInteractive));
    }
    void close(){closed=true;}
}
