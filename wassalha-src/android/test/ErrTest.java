public class ErrTest {
    public static void main(String[] a) {
        String[] samples = {
            "Connection reset",
            "java.net.SocketTimeoutException: Read timed out",
            "Connection refused",
            "HTTP 403",
            "java.io.IOException: Broken pipe",
            "java.net.NoRouteToHostException: No route to host",
            "No space left on device",
            "something odd"
        };
        for (String s : samples) System.out.println(s + "  ->  " + eg.wassalha.Server.plainError(s));
        if (a.length > 0) System.out.println("ARG -> " + eg.wassalha.Server.plainError(a[0]));
    }
}
