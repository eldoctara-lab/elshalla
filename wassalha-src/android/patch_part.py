import io

p = 'src/eg/wassalha/Server.java'
s = open(p, encoding='utf-8').read()

s = s.replace('pool = Executors.newFixedThreadPool(6);', 'pool = Executors.newFixedThreadPool(24);', 1)

old_state = '''                } else if ("/api/state".equals(path)) {
                    String nm = safeName(q.get("name") == null ? "file" : q.get("name"));
                    long want = 0;
                    try { want = Long.parseLong(q.get("size")); } catch (Exception e) { }
                    File f = new File(inbox, nm);
                    long have = f.exists() ? f.length() : 0;
                    if (want > 0 && have >= want) have = 0;
                    sendJson(out, 200, "{\\"have\\":" + have + "}");
                }'''

new_state = '''                } else if ("/api/keys".equals(path)) {
                    int n = 8;
                    try { n = Math.max(1, Math.min(64, Integer.parseInt(q.get("n")))); } catch (Exception e) { }
                    StringBuilder sb = new StringBuilder("{\\"k\\":\\"");
                    sb.append(keys == null ? "" : b64(keys.publicKey())).append("\\",\\"ns\\":[");
                    for (int i = 0; i < n; i++) {
                        if (i > 0) sb.append(',');
                        sb.append('"').append(newNonce()).append('"');
                    }
                    sb.append("]}");
                    sendJson(out, 200, sb.toString());
                } else if ("/api/state".equals(path)) {
                    String nm = safeName(q.get("name") == null ? "file" : q.get("name"));
                    long want = 0;
                    try { want = Long.parseLong(q.get("size")); } catch (Exception e) { }
                    File f = new File(inbox, nm);
                    long have = f.exists() ? f.length() : 0;
                    if (want > 0 && have >= want) have = 0;
                    StringBuilder done = new StringBuilder("[");
                    File st = new File(inbox, nm + ".partstate");
                    boolean first = true;
                    if (st.exists()) {
                        java.io.BufferedReader br = new java.io.BufferedReader(
                                new java.io.InputStreamReader(new FileInputStream(st), StandardCharsets.UTF_8));
                        String line;
                        while ((line = br.readLine()) != null) {
                            line = line.trim();
                            if (line.isEmpty()) continue;
                            if (!first) done.append(',');
                            first = false;
                            done.append(line);
                        }
                        br.close();
                    }
                    done.append("]");
                    sendJson(out, 200, "{\\"have\\":" + have + ",\\"done\\":" + done + "}");
                }'''

assert old_state in s, 'state anchor'
s = s.replace(old_state, new_state, 1)

old_ask_route = '                } else if ("/api/ask".equals(path)) {'

part_route = '''                } else if ("/api/part".equals(path) && "POST".equals(method)) {
                    String name = q.get("name") == null ? "file" : q.get("name");
                    String dev = headers.get("x-dev");
                    String xKey = headers.get("x-key");
                    String xPub = headers.get("x-pub");
                    String xSig = headers.get("x-sig");
                    String xNonce = headers.get("x-nonce");
                    String wantMd5 = headers.get("x-md5");
                    long len = 0;
                    try { len = Long.parseLong(headers.get("content-length")); } catch (Exception e) { }
                    long off = 0;
                    try { off = Long.parseLong(q.get("off")); } catch (Exception e) { }
                    long total = 0;
                    try { total = Long.parseLong(q.get("total")); } catch (Exception e) { }
                    int idx = 0;
                    try { idx = Integer.parseInt(q.get("i")); } catch (Exception e) { }
                    int parts = 1;
                    try { parts = Integer.parseInt(q.get("parts")); } catch (Exception e) { }
                    if (off < 0 || total <= 0 || idx < 0 || parts < 1) {
                        sendJson(out, 400, "{\\"error\\":\\"range\\"}"); s.close(); return;
                    }
                    boolean signed = keys != null && dev != null && xSig != null && xNonce != null;
                    if (signed && !useNonce(xNonce)) {
                        sendJson(out, 403, "{\\"error\\":\\"replay\\"}"); s.close(); return;
                    }
                    boolean trusted = false;
                    if (signed) {
                        try {
                            byte[] stored = keys.trustedKey(dev);
                            if (stored != null && xPub != null && stored.length == unb64(xPub).length) {
                                String signedData = name + "|" + len + "|" + (wantMd5 == null ? "" : wantMd5) + "|" + off + "|" + xNonce;
                                trusted = keys.verify(dev, signedData.getBytes(StandardCharsets.UTF_8), unb64(xSig));
                            }
                        } catch (Throwable ignore) { }
                    }
                    boolean pinOk = false;
                    if (!trusted && q.get("pin") != null) pinOk = checkPin(q.get("pin"));
                    if (!trusted && !pinOk) { sendJson(out, 403, "{\\"error\\":\\"pin\\"}"); s.close(); return; }

                    File target1 = new File(inbox, safeName(name));
                    java.io.InputStream src = len > 0 ? new Bounded(in, len) : in;
                    java.io.InputStream body = src;
                    String mode = "plain";
                    if (xKey != null && keys != null) {
                        byte[] iv = new byte[16];
                        int rd = 0;
                        while (rd < 16) { int n = src.read(iv, rd, 16 - rd); if (n <= 0) break; rd += n; }
                        byte[] sk = keys.unwrap(unb64(xKey));
                        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                        ci.init(javax.crypto.Cipher.DECRYPT_MODE, new javax.crypto.spec.SecretKeySpec(sk, "AES"),
                                new javax.crypto.spec.IvParameterSpec(iv));
                        body = new javax.crypto.CipherInputStream(src, ci);
                        mode = "key";
                    } else if ("1".equals(q.get("enc"))) {
                        byte[] iv = new byte[16];
                        int rd = 0;
                        while (rd < 16) { int n = src.read(iv, rd, 16 - rd); if (n <= 0) break; rd += n; }
                        javax.crypto.Cipher ci = javax.crypto.Cipher.getInstance("AES/CBC/PKCS5Padding");
                        ci.init(javax.crypto.Cipher.DECRYPT_MODE, keyFromPin(pin), new javax.crypto.spec.IvParameterSpec(iv));
                        body = new javax.crypto.CipherInputStream(src, ci);
                        mode = "pin";
                    }
                    RandomAccessFile raf = new RandomAccessFile(target1, "rw");
                    raf.seek(off);
                    byte[] buf = new byte[262144];
                    long got = 0;
                    final String upKey = (q.get("from") == null ? "" : q.get("from")) + "|" + name;
                    ups.putIfAbsent(upKey, new long[]{0, total});
                    upNames.put(upKey, name);
                    upFrom.put(upKey, q.get("from") == null ? "" : q.get("from"));
                    long partStart = System.currentTimeMillis();
                    if (!partStarted.containsKey(name)) partStarted.put(name, partStart);
                    while (true) {
                        int n = body.read(buf, 0, buf.length);
                        if (n <= 0) break;
                        raf.write(buf, 0, n);
                        got += n;
                        long[] v = ups.get(upKey);
                        if (v != null) v[0] = Math.min(total, v[0] + n);
                    }
                    raf.close();
                    File st = new File(inbox, safeName(name) + ".partstate");
                    synchronized (partLock) {
                        FileOutputStream fo = new FileOutputStream(st, true);
                        fo.write((idx + "\\n").getBytes(StandardCharsets.UTF_8));
                        fo.close();
                    }
                    int doneCount = 0;
                    java.io.BufferedReader br = new java.io.BufferedReader(
                            new java.io.InputStreamReader(new FileInputStream(st), StandardCharsets.UTF_8));
                    String line;
                    while ((line = br.readLine()) != null) if (!line.trim().isEmpty()) doneCount++;
                    br.close();
                    boolean complete = doneCount >= parts;
                    String have = null;
                    boolean md5ok = false;
                    if (complete) {
                        ups.remove(upKey);
                        have = md5OfFile(target1);
                        md5ok = wantMd5 != null && have != null && wantMd5.equalsIgnoreCase(have);
                        Long t0 = partStarted.remove(name);
                        st.delete();
                        if (received != null) {
                            try {
                                received.onFile(target1, name, q.get("from"), md5ok, wantMd5 != null,
                                        System.currentTimeMillis() - (t0 == null ? partStart : t0), have);
                            } catch (Throwable ignore) { }
                        }
                    }
                    sendJson(out, 200, "{\\"ok\\":true,\\"part\\":" + idx + ",\\"got\\":" + got + ",\\"done\\":" + doneCount
                            + ",\\"parts\\":" + parts + ",\\"complete\\":" + complete + ",\\"md5ok\\":" + md5ok
                            + ",\\"md5\\":\\"" + (have == null ? "" : have) + "\\",\\"mode\\":\\"" + mode + "\\"}");
''' + old_ask_route

assert old_ask_route in s, 'ask route anchor'
s = s.replace(old_ask_route, part_route, 1)


open(p, 'w', encoding='utf-8').write(s)
print('part route added')
