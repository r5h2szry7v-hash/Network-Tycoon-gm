package com.networktycoongames.app;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.Map;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppBarsPlugin.class);
        super.onCreate(savedInstanceState);
        bridge.setWebViewClient(new FolderIndexClient(bridge));
    }

    /**
     * The site links to games by folder ("/flow/", "/daily/?pack=1"). Capacitor's local server would answer every
     * path without a file extension with the root index.html (single-page-app mode), so each game opened the home
     * page. This client serves the folder's own index.html instead; the page keeps its folder URL, so its relative
     * links still work.
     */
    static class FolderIndexClient extends BridgeWebViewClient {

        private final Bridge bridge;

        FolderIndexClient(Bridge bridge) {
            super(bridge);
            this.bridge = bridge;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String path = url.getPath();
            String host = bridge.getHost();
            if (path != null && path.endsWith("/") && host != null && host.equals(url.getHost())) {
                Uri folderIndex = url.buildUpon().path(path + "index.html").build();
                return bridge.getLocalServer().shouldInterceptRequest(new RewrittenRequest(request, folderIndex));
            }
            return super.shouldInterceptRequest(view, request);
        }
    }

    /** The same request, for another URL. */
    static class RewrittenRequest implements WebResourceRequest {

        private final WebResourceRequest original;
        private final Uri url;

        RewrittenRequest(WebResourceRequest original, Uri url) {
            this.original = original;
            this.url = url;
        }

        @Override
        public Uri getUrl() {
            return url;
        }

        @Override
        public boolean isForMainFrame() {
            return original.isForMainFrame();
        }

        @Override
        public boolean isRedirect() {
            return original.isRedirect();
        }

        @Override
        public boolean hasGesture() {
            return original.hasGesture();
        }

        @Override
        public String getMethod() {
            return original.getMethod();
        }

        @Override
        public Map<String, String> getRequestHeaders() {
            return original.getRequestHeaders();
        }
    }
}
