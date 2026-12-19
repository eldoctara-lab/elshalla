p = 'src/eg/wassalha/Server.java'
s = open(p, encoding='utf-8').read()

# Media bridge
anchor = '    public interface Assets { byte[] read(String path) throws IOException; }'
media = '''    /** Media library + icons, implemented by the app over MediaStore. */
    public interface Media {
        String list(String kind, int offset, int limit);   // JSON: {"items":[...]} or {"need":true}
        byte[] thumb(String id, String kind);              // small JPEG, or null
        byte[] icon(String pkg);                           // app icon PNG, or null
    }

    private Media media;

    public void setMedia(Media m) { this.media = m; }

''' + anchor
assert anchor in s
s = s.replace(anchor, media, 1)

# routes
old = '''                } else if ("/api/keys".equals(path)) {'''
new = '''                } else if ("/api/media".equals(path)) {
                    String kind = q.get("kind") == null ? "image" : q.get("kind");
                    int off = 0, lim = 60;
                    try { off = Math.max(0, Integer.parseInt(q.get("off"))); } catch (Exception e) { }
                    try { lim = Math.max(1, Math.min(200, Integer.parseInt(q.get("n")))); } catch (Exception e) { }
                    String body = media == null ? "{\\"items\\":[]}" : media.list(kind, off, lim);
                    sendJson(out, 200, body == null ? "{\\"items\\":[]}" : body);
                } else if ("/thumb".equals(path) || "/icon".equals(path)) {
                    byte[] img = null;
                    if (media != null) {
                        try {
                            img = "/thumb".equals(path) ? media.thumb(q.get("id"), q.get("kind")) : media.icon(q.get("pkg"));
                        } catch (Throwable ignore) { }
                    }
                    if (img == null || img.length == 0) { send(out, 404, "image/png", new byte[0], null); }
                    else { send(out, 200, "image/jpeg", img, "Cache-Control: max-age=86400\\r\\n"); }
                } else if ("/api/keys".equals(path)) {'''
assert old in s
s = s.replace(old, new, 1)
open(p, 'w', encoding='utf-8').write(s)
print('server media routes added')
