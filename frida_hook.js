// Meituan dispatch hook - read-only
// Extracts dispatch data before SSL encryption

Java.perform(function() {
    console.log("[*] Meituan dispatch hook loaded");

    // Hook OkHttp Request
    try {
        var Request = Java.use("okhttp3.Request");
        Request.$init.overload('okhttp3.HttpUrl', 'okhttp3.RequestBody').implementation = function(url, body) {
            var urlStr = url.toString();
            if (urlStr.indexOf("dispatch") !== -1 || urlStr.indexOf("meituan") !== -1) {
                console.log("[REQUEST] " + urlStr);
                if (body) {
                    try {
                        var bodyStr = body.toString();
                        console.log("[BODY] " + bodyStr.substring(0, 500));
                    } catch(e) {}
                }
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

    // Hook SSL pinning bypass (read-only, no modification)
    try {
        var CertificatePinner = Java.use("okhttp3.CertificatePinner");
        CertificatePinner.check.overload(
            'java.lang.String',
            'java.util.List'
        ).implementation = function(hostname, peerCertificates) {
            console.log("[PINNING] " + hostname + " - passing through");
        };
        console.log("[+] CertificatePinner hooked");
    } catch(e) {
        console.log("[-] CertificatePinner hook failed: " + e);
    }

    console.log("[*] All hooks loaded. Waiting for dispatch data...");
});
