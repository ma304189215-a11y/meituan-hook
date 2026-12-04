// Meituan dispatch hook + detection analyzer
// Run: frida -U -f com.sankuai.meituan.dispatch -l frida_analyze.js

Java.perform(function() {
    console.log("========== MEITUAN ANALYSIS START ==========");

    var results = {
        detection: {},
        hooks: {},
        dispatchData: []
    };

    // === DETECTION PROBE ===
    console.log("\n[1] DETECTION PROBE");

    // su check
    try {
        var File = Java.use("java.io.File");
        var paths = ["/system/bin/su", "/system/xbin/su", "/sbin/su", "/magisk"];
        for (var i = 0; i < paths.length; i++) {
            if (File.$new(paths[i]).exists()) {
                console.log("  [ROOT] Found: " + paths[i]);
                results.detection[paths[i]] = true;
            }
        }
    } catch(e) {}

    // frida process check
    try {
        var Runtime = Java.use("java.lang.Runtime");
        var p = Runtime.getRuntime().exec(["sh", "-c", "ps -A 2>/dev/null | grep -i frida || ps | grep -i frida"]);
        var br = Java.use("java.io.BufferedReader").$new(Java.use("java.io.InputStreamReader").$new(p.getInputStream()));
        var line = br.readLine();
        while (line !== null) {
            console.log("  [FRIDA] Process: " + line);
            results.detection.fridaProcess = line;
            line = br.readLine();
        }
    } catch(e) {}

    // Xposed check
    try {
        Java.use("de.robv.android.xposed.XposedBridge");
        console.log("  [XPOSED] Framework detected");
        results.detection.xposed = true;
    } catch(e) {}

    // Accessibility check
    try {
        var ctx = Java.use("android.app.ActivityThread").currentApplication().getApplicationContext();
        var enabled = ctx.getEnabledAccessibilityServiceList();
        if (enabled && enabled.size() > 0) {
            for (var j = 0; j < enabled.size(); j++) {
            console.log("  [ACCESSIBILITY] " + enabled.get(j));
            results.detection.accessibility = enabled.get(j);
        }
        }
    } catch(e) {}

    // Magisk check
    try {
        var magiskPaths = ["/data/adb/magisk", "/sbin/.magisk", "/cache/magisk"];
        for (var k = 0; k < magiskPaths.length; k++) {
            if (File.$new(magiskPaths[k]).exists()) {
                console.log("  [MAGISK] Found: " + magiskPaths[k]);
                results.detection[magiskPaths[k]] = true;
            }
        }
    } catch(e) {}

    console.log("  Detection probe complete.\n");

    // === OKHTTP HOOK ===
    console.log("[2] OKHTTP HOOK");

    function vibrate(ms) {
        try {
            var Vibrator = Java.use("android.os.Vibrator");
            var ctx = Java.use("android.app.ActivityThread").currentApplication().getApplicationContext();
            var vib = ctx.getSystemService(" Vibrator");
            if (vib) { vib.vibrate(ms); console.log("  [VIBRATE] " + ms + "ms"); }
        } catch(e) {}
    }

    function bringToFront() {
        try {
            var Intent = Java.use("android.content.Intent");
            var ctx = Java.use("android.app.ActivityThread").currentApplication().getApplicationContext();
            var intent = ctx.getPackageManager().getLaunchIntentForPackage("com.sankuai.meituan.dispatch");
            if (intent) { intent.addFlags(0x10000000); ctx.startActivity(intent); console.log("  [FOREGROUND] Meituan brought to front"); }
        } catch(e) {}
    }

    // Request hook
    try {
        var Request = Java.use("okhttp3.Request");
        Request.$init.overload('okhttp3.HttpUrl', 'okhttp3.RequestBody').implementation = function(url, body) {
            var urlStr = url.toString();
            if (urlStr.indexOf("dispatch") !== -1 || urlStr.indexOf("meituan") !== -1 || urlStr.indexOf("order") !== -1) {
                console.log("  [REQUEST] " + urlStr);
                results.dispatchData.push({type: "request", url: urlStr});
                vibrate(1000);
                bringToFront();
            }
            return this.$init(url, body);
        };
        console.log("  [+] OkHttp Request hooked");
        results.hooks.request = true;
    } catch(e) {
        console.log("  [-] OkHttp Request hook FAILED: " + e);
        results.hooks.request = false;
    }

    // Response hook
    try {
        var Response = Java.use("okhttp3.Response");
        Response.body.implementation = function() {
            var body = this.body();
            if (body) {
                try {
                    var bodyStr = body.string();
                    if (bodyStr.indexOf("dispatch") !== -1 || bodyStr.indexOf("order") !== -1 || bodyStr.indexOf("price") !== -1) {
                        console.log("  [RESPONSE] " + bodyStr.substring(0, 2000));
                        results.dispatchData.push({type: "response", data: bodyStr.substring(0, 2000)});
                    }
                } catch(e) {}
            }
            return body;
        };
        console.log("  [+] OkHttp Response hooked");
        results.hooks.response = true;
    } catch(e) {
        console.log("  [-] OkHttp Response hook FAILED: " + e);
        results.hooks.response = false;
    }

    // Cert pinning
    try {
        var CP = Java.use("okhttp3.CertificatePinner");
        CP.check.overload('java.lang.String', 'java.util.List').implementation = function(hostname, certs) {
            console.log("  [PINNING] " + hostname + " - bypassed");
        };
        console.log("  [+] CertificatePinner hooked");
        results.hooks.pinning = true;
    } catch(e) {
        console.log("  [-] CertificatePinner hook FAILED: " + e);
        results.hooks.pinning = false;
    }

    // === SUMMARY ===
    console.log("\n========== SUMMARY ==========");
    console.log("Detection: " + JSON.stringify(results.detection));
    console.log("Hooks: " + JSON.stringify(results.hooks));
    console.log("Dispatch data captured: " + results.dispatchData.length + " items");
    console.log("========== ANALYSIS COMPLETE ==========");

    // Keep alive
    setInterval(function() {
        console.log("[*] Still monitoring... dispatch data: " + results.dispatchData.length);
    }, 10000);
});
