package com.deeni.app;

import android.Manifest;
import android.content.pm.PackageManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

/** Reverse-geocodes only a GPS fix supplied by the app, never inventing a house number. */
@CapacitorPlugin(name = "PreciseAddress")
public class PreciseAddressPlugin extends Plugin {
    private static final AtomicBoolean busy = new AtomicBoolean(false);

    @PluginMethod
    public void reverse(PluginCall call) {
        Double lat = call.getDouble("lat"), lon = call.getDouble("lon"), accuracy = call.getDouble("accuracy");
        if (lat == null || lon == null || accuracy == null || !Double.isFinite(lat)
                || !Double.isFinite(lon) || !Double.isFinite(accuracy)
                || Math.abs(lat) > 90 || Math.abs(lon) > 180 || accuracy <= 0 || accuracy > 150) {
            call.resolve(new JSObject()); return;
        }
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED || !Geocoder.isPresent() || !busy.compareAndSet(false, true)) {
            call.resolve(new JSObject()); return;
        }
        // Legacy synchronous API also works on current Android when called off the UI thread.
        // Only a single request may be in flight; the web layer has a bounded fallback timeout.
        new Thread(() -> {
            JSObject result = new JSObject();
            try {
                Geocoder geocoder = new Geocoder(getContext().getApplicationContext(), new Locale("ar"));
                List<Address> addresses = geocoder.getFromLocation(lat, lon, 1);
                if (addresses != null && !addresses.isEmpty()) {
                    Address a = addresses.get(0);
                    put(result, "country", a.getCountryName());
                    put(result, "state", a.getAdminArea());
                    put(result, "city", a.getLocality());
                    put(result, "area", a.getSubLocality());
                    put(result, "road", a.getThoroughfare());
                    if (accuracy <= 15 && a.getThoroughfare() != null && a.hasLatitude() && a.hasLongitude()) {
                        float[] distance = new float[1];
                        Location.distanceBetween(lat, lon, a.getLatitude(), a.getLongitude(), distance);
                        if (distance[0] <= 15) put(result, "house", a.getSubThoroughfare());
                    }
                }
            } catch (Exception unavailable) {
                // The web layer can use the existing fallback providers.
            } finally {
                busy.set(false);
                call.resolve(result);
            }
        }, "deeni-address").start();
    }

    private static void put(JSObject object, String key, String value) {
        if (value != null && !value.trim().isEmpty()) object.put(key, value.trim());
    }
}
