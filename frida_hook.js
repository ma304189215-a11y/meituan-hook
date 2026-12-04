// Meituan dispatch hook - read-only
// Extracts dispatch data, vibrates + brings app to foreground on good order

Java.perform(function() {
    console.log("[*] Meituan dispatch hook loaded");

    // Vibration helper
    function vibrate(ms) {
        try {
            var Vibrator = Java.use("android.os.Vibrator");
            var Context = Java.use("android.app.ActivityThread");
            var context = Context.currentApplication().getApplicationContext();
            var vibrator = context.getSystemService(" Vibrator");
            if (vibrator) {
                vibrator.vibrate(ms);
                console.log("[VIBRATE] " + ms + "ms");
            }
        } catch(e) {
            console.log("[-] Vibrate failed: " + e);
        }
    }

    // Bring app to foreground
    function bringToFront() {
        try {
            var Intent = Java.use("android.content.Intent");
            var ActivityThread = Java.use("android.app.ActivityThread");
            var context = ActivityThread.currentApplication().getApplicationContext();
            var intent = context.getPackageManager().getLaunchIntentForPackage("com.sankuai.meituan.dispatch");
            if (intent) {
                intent.addFlags(0x10000000);
                context.startActivity(intent);
                console.log("[FOREGROUND] Meituan brought to front");
            }
        } catch(e) {
            console.log("[-] Foreground failed: " + e);
        }
    }

    // Hook OkHttp Request
    try {
        var Request = Java.use("okhttp3.Request");
        Request.$init.overload('okhttp3.HttpUrl', 'okhttp3.RequestBody').implementation = function(url, body) {
            var urlStr = url.toString();
            if (urlStr.indexOf("dispatch") !== -1 || urlStr.indexOf("meituan") !== -1) {
                console.log("[REQUEST] " + urlStr);
                // Good order detected - vibrate + foreground
                vibrate(1000);
                bringToFront();
            }
            return this.$init(url, body);
        };
        console.log("[+] OkHttp Request hooked");
    } catch(e) {
        console.log("[-] OkHttp Request hook failed: " + e);
    }

    // Hook OkHttp Response
    try {
        var Response = Java.use("okhttp3.Response");
        Response.body.implementation = function() {
            var body = this.body();
            if (body) {
                try {
                    var bodyStr = body.string();
                    if (bodyStr.indexOf("dispatch") !== -1 || bodyStr.indexOf("order") !== -1) {
                        console.log("[RESPONSE] " + bodyStr.substring(0, 1000));
                    }
                } catch(e) {}
            }
            return body;
        };
        console.log("[+] OkHttp Response hooked");
    } catch(e) {
        console.log("[-] OkHttp Response hook failed: " + e);
    }

    console.log("[*] All hooks loaded. Waiting for dispatch data...");
});
