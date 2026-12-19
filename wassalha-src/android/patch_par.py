p = 'src/eg/wassalha/MainActivity.java'
s = open(p, encoding='utf-8').read()

# --- parallel path hook inside uploadOne ---
old = '''            long remain = it.size - have;
            long encLen = ((remain / 16) + 1) * 16 + 16;'''
new = '''            long remain = it.size - have;
            if (have == 0 && it.size >= 8L * 1024 * 1024 && rkey != null) {
                if (parallelUpload(url, it, rkey, myPub)) return;
            }
            long encLen = ((remain / 16) + 1) * 16 + 16;'''
assert old in s, 'uploadOne hook'
s = s.replace(old, new, 1)

# --- the parallel sender, inserted before plainError ---
anchor = '    private static String fpFrom(String url) {'
par = '''    /** Parts already uploaded for a file we resumed, keyed by "name|chunk". */
    private final java.util.Map<String, java.util.Set<Integer>> doneParts =
            new java.util.concurrent.ConcurrentHashMap<String, java.util.Set<Integer>>();

    private int chunkMb() {
        return getSharedPreferences("nawelni", MODE_PRIVATE).getInt("chunkMB", 4);
    }

    private int workers() {
        int cores = Runtime.getRuntime().availableProcessors();
        return cores >= 4 ? 6 : 4;
    }

    private java.util.List<String> fetchNonces(String base, int n) {
        java.util.List<String> out = new java.util.ArrayList<String>();
        String body = textOf(base + "/api/keys?n=" + Math.max(1, Math.min(60, n)));
        int i = body == null ? -1 : body.indexOf("\\"ns\\":[");
        if (i < 0) return out;
        int j = body.indexOf(']', i);
        if (j < 0) return out;
        for (String part : body.substring(i + 6, j).split(",")) {
            String t = part.trim();
            if (t.length() > 2) out.add(t.substring(1, t.length() - 1));
        }
        return out;
    }

    /** Several connections on one file, each sending its own slice, reassembled by the receiver. */
    private boolean parallelUpload(final String url, final Server.Item it, final String rkey, final String myPub) {
        final long size = it.size;
        final int chunk = Math.max(1, chunkMb()) * 1024 * 1024;
        final int parts = (int) ((size + chunk - 1) / chunk);
        final int nWorkers = Math.min(workers(), parts);
        final String partBase = url.replace("/api/send", "/api/part");
        final String md5 = md5Of(it.blob);
        if (md5 == null) return false;

        final byte[] sk = new byte[32];
        new java.security.SecureRandom().nextBytes(sk);
        final String wrapped;
        try {
            javax.crypto.Cipher rc = javax.crypto.Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
            rc.init(javax.crypto.Cipher.ENCRYPT_MODE, java.security.KeyFactory.getInstance("RSA")
                    .generatePublic(new java.security.spec.X509EncodedKeySpec(Server.unb64(rkey))));
            wrapped = Server.b64(rc.doFinal(sk));
        } catch (Throwable t) { return false; }

        final java.util.List<String> nonces = fetchNonces(url, parts + 4);
        if (nonces.size() < parts) return false;

        final java.util.Set<Integer> done = java.util.Collections.newSetFromMap(new java.util.concurrent.ConcurrentHashMap<Integer, Boolean>());
        doneParts.put(it.name + "|" + chunk, done);
        final java.util.concurrent.atomic.AtomicInteger idx = new java.util.concurrent.atomic.AtomicInteger(0);
        final java.util.concurrent.atomic.AtomicLong sent = new java.util.concurrent.atomic.AtomicLong(0);
        final java.util.concurrent.atomic.AtomicBoolean failed = new java.util.concurrent.atomic.AtomicBoolean(false);
        final long started = System.currentTimeMillis();

        Thread[] ts = new Thread[nWorkers];
        for (int w = 0; w < nWorkers; w++) {
            ts[w] = new Thread(new Runnable() {
                public void run() {
                    while (!failed.get()) {
                        int i = idx.getAndIncrement();
                        if (i >= parts) break;
                        try {
                            long off = (long) i * chunk;
                            int len = (int) Math.min(chunk, size - off);
                            byte[] data = new byte[len];
                            java.io.InputStream is = it.blob.open();
                            long skip = 0;
                            while (skip < off) {
                                long n = is.skip(off - skip);
                                if (n > 0) { skip += n; continue; }
                                if (is.read() < 0) break;
                                skip++;
                            }
                            int read = 0;
                            while (read < len) {
                                int n = is.read(data, read, len - read);
                                if (n <= 0) break;
                                read += n;
                            }
                            is.close();
                            if (read != len) throw new java.io.IOException("short read");
                            byte[] iv = new byte[16];
                            new java.security.SecureRandom().nextBytes(iv);
                            javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                            ci.init(javax.crypto.Cipher.ENCRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                                    new javax.crypto.spec.IvParameterSpec(iv));
                            byte[] ct = ci.doFinal(data);
                            String nonce = nonces.get(i);
                            String signedData = it.name + "|" + (ct.length + 16) + "|" + md5 + "|" + off + "|" + nonce;
                            java.security.Signature sg = java.security.Signature.getInstance("SHA256withRSA");
                            sg.initSign(ownKeys().getPrivate());
                            sg.update(signedData.getBytes("UTF-8"));
                            String sig = Server.b64(sg.sign());

                            String u = partBase + "&name=" + URLEncoder.encode(it.name, "UTF-8")
                                    + "&dev=" + URLEncoder.encode(deviceId(), "UTF-8")
                                    + "&off=" + off + "&total=" + size + "&i=" + i + "&parts=" + parts;
                            HttpURLConnection con = (HttpURLConnection) new URL(u).openConnection();
                            con.setRequestMethod("POST");
                            con.setDoOutput(true);
                            con.setFixedLengthStreamingMode(ct.length + 16);
                            con.setConnectTimeout(15000);
                            con.setReadTimeout(120000);
                            con.setRequestProperty("X-Md5", md5);
                            con.setRequestProperty("X-Dev", deviceId());
                            con.setRequestProperty("X-Key", wrapped);
                            con.setRequestProperty("X-Pub", myPub);
                            con.setRequestProperty("X-Nonce", nonce);
                            con.setRequestProperty("X-Sig", sig);
                            java.io.OutputStream os = con.getOutputStream();
                            os.write(iv);
                            os.write(ct);
                            os.close();
                            int code = con.getResponseCode();
                            if (code != 200) throw new java.io.IOException("HTTP " + code);
                            con.disconnect();
                            done.add(i);
                            long now = sent.addAndGet(len);
                            js("window.onUp&&window.onUp('" + esc(it.name) + "'," + now + "," + size + ")");
                        } catch (Throwable t) {
                            failed.set(true);
                            js("window.onUpErr&&window.onUpErr('" + esc(it.name) + "','" + esc(Server.plainError(String.valueOf(t.getMessage()))) + "')");
                        }
                    }
                }
            });
            ts[w].start();
        }
        for (Thread t : ts) {
            try { t.join(); } catch (Throwable ignore) { }
        }
        doneParts.remove(it.name + "|" + chunk);
        if (failed.get()) return true;

        long ms = System.currentTimeMillis() - started;
        double mbs = (size / 1048576.0) / Math.max(0.001, ms / 1000.0);
        getSharedPreferences("nawelni", MODE_PRIVATE).edit()
                .putInt("chunkMB", mbs < 3 ? 2 : 4)
                .putLong("lastMBps", (long) mbs).apply();
        js("window.onUp&&window.onUp('" + esc(it.name) + "'," + size + "," + size + ")");
        return true;
    }

''' + anchor
assert anchor in s, 'anchor'
s = s.replace(anchor, par, 1)

open(p, 'w', encoding='utf-8').write(s)
print('parallel sender added')
