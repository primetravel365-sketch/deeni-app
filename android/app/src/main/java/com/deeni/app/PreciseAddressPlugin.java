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
import java.util.concurrent.Semaphore;

/** Reverse-geocodes only a GPS fix supplied by the app, never inventing a house number. */
@CapacitorPlugin(name = "PreciseAddress")
public class PreciseAddressPlugin extends Plugin {
    private static final Semaphore inFlight = new Semaphore(2);

    @PluginMethod
    public void reverse(PluginCall call) {
        Double lat = call.getDouble("lat"), lon = call.getDouble("lon"), accuracy = call.getDouble("accuracy");
        if (lat == null || lon == null || accuracy == null || !Double.isFinite(lat)
                || !Double.isFinite(lon) || !Double.isFinite(accuracy)
                || Math.abs(lat) > 90 || Math.abs(lon) > 180 || accuracy <= 0 || accuracy > 150) {
            call.resolve(new JSObject()); return;
        }
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED || !Geocoder.isPresent() || !inFlight.tryAcquire()) {
            call.resolve(new JSObject()); return;
        }
        // Legacy synchronous API also works on current Android when called off the UI thread.
        // At most two requests may be in flight so a refined fix can replace an earlier one.
        new Thread(() -> {
            JSObject result = new JSObject();
            try {
                String lang=call.getString("language","ar");
                if("ku".equals(lang))lang="ckb";else if("prs".equals(lang))lang="fa-AF";
                Geocoder geocoder = new Geocoder(getContext().getApplicationContext(), Locale.forLanguageTag(lang));
                List<Address> addresses = geocoder.getFromLocation(lat, lon, 5);
                if (addresses != null && !addresses.isEmpty()) {
                    Address a = addresses.get(0);
                    if(accuracy<=15){
                        Address nearest=null;float closest=Float.MAX_VALUE;
                        for(Address candidate:addresses){
                            if(candidate.getSubThoroughfare()==null||candidate.getThoroughfare()==null||!candidate.hasLatitude()||!candidate.hasLongitude())continue;
                            float[] near=new float[1];Location.distanceBetween(lat,lon,candidate.getLatitude(),candidate.getLongitude(),near);
                            if(near[0]<=15&&near[0]<closest){nearest=candidate;closest=near[0];}
                        }
                        if(nearest!=null)a=nearest;
                    }
                    put(result, "country", a.getCountryName());
                    put(result, "countryCode", a.getCountryCode());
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
                inFlight.release();
                call.resolve(result);
            }
        }, "deeni-address").start();
    }

    private static void put(JSObject object, String key, String value) {
        if (value != null && !value.trim().isEmpty()) object.put(key, value.trim());
    }
}
