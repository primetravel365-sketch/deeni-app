package com.deeni.app;
final class ExactAlarmPolicy {
    static boolean arm(boolean allowed, Runnable exact, Runnable approximate) {
        if (allowed) {
            try { exact.run(); return true; }
            catch (SecurityException revoked) { /* Permission changed after check. */ }
        }
        approximate.run();
        return false;
    }
}
