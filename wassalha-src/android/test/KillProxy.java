import java.io.*; import java.net.*;
/** Cuts every connection after N uploaded bytes, to simulate the network dying mid-transfer. */
public class KillProxy {
    static long budget;
    public static void main(String[] a) throws Exception {
        final int listen=Integer.parseInt(a[0]); final String host=a[1]; final int port=Integer.parseInt(a[2]);
        budget=Long.parseLong(a[3]);
        ServerSocket ss=new ServerSocket(); ss.setReuseAddress(true); ss.bind(new InetSocketAddress(listen),100);
        System.out.println("killproxy "+listen+" budget="+budget);
        while(true){ final Socket c=ss.accept(); new Thread(new Runnable(){public void run(){h(c,host,port);}}).start(); }
    }
    static void h(final Socket c, String host, int port){
        try{
            final Socket s=new Socket(host,port); s.setTcpNoDelay(true);
            final long[] sent={0};
            Thread up=new Thread(new Runnable(){public void run(){
                byte[] b=new byte[16384];
                try{ InputStream in=c.getInputStream(); OutputStream out=s.getOutputStream(); int n;
                    while((n=in.read(b))>0){ out.write(b,0,n); out.flush(); sent[0]+=n; if(sent[0]>budget){ try{c.close();}catch(Exception e){} try{s.close();}catch(Exception e){} return; } }
                }catch(Exception e){}
                try{s.shutdownOutput();}catch(Exception e){}
            }});
            up.start();
            byte[] b=new byte[16384]; InputStream in=s.getInputStream(); OutputStream out=c.getOutputStream(); int n;
            while((n=in.read(b))>0){ out.write(b,0,n); out.flush(); }
            c.close(); s.close();
        }catch(Exception e){ try{c.close();}catch(Exception x){} }
    }
}
