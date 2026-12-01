#!/usr/bin/env python3
"""Optional trusted local scripts runner; not a sandbox."""
import http.server, json, pathlib, shutil, subprocess, tempfile, threading, sys
ROOT=pathlib.Path(__file__).resolve().parents[1]; PORT=8765; LOCK=threading.Lock()
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def valid_host(self): return self.headers.get('Host') in (f'127.0.0.1:{PORT}',f'localhost:{PORT}')
    def do_GET(self):
        if not self.valid_host(): self.send_error(403); return
        super().do_GET()
    def respond(self,status,body):
        data=json.dumps(body).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def do_POST(self):
        allowed=(f'http://127.0.0.1:{PORT}',f'http://localhost:{PORT}')
        if self.path!='/api/groovy' or not self.valid_host() or self.headers.get('Origin') not in allowed or self.headers.get('Content-Type')!='application/json': self.respond(403,{'error':'Local same-origin requests only'});return
        if not LOCK.acquire(False): self.respond(429,{'error':'Runner busy'});return
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=500000: raise ValueError('Invalid request size')
            data=json.loads(self.rfile.read(n))
            if not isinstance(data.get('script'),str) or not isinstance(data.get('body'),str): raise ValueError('Script and body must be strings')
            with tempfile.TemporaryDirectory(prefix='btp-groovy-') as tmp:
                inp=pathlib.Path(tmp)/'input.json';out=pathlib.Path(tmp)/'output.json';inp.write_text(json.dumps(data),encoding='utf-8')
                p=subprocess.run([shutil.which('groovy'),str(ROOT/'local-runner'/'run.groovy'),str(inp),str(out)],cwd=tmp,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=15,check=False)
                if p.returncode or not out.exists(): self.respond(400,{'error':p.stderr.decode(errors='replace')[-5000:] or 'Groovy execution failed'});return
                if out.stat().st_size>500000: raise ValueError('Output exceeds limit')
                self.respond(200,json.loads(out.read_text(encoding='utf-8')))
        except subprocess.TimeoutExpired: self.respond(408,{'error':'Groovy execution timed out (15 seconds)'})
        except Exception as e: self.respond(400,{'error':str(e)})
        finally: LOCK.release()
if __name__=='__main__':
    if not shutil.which('groovy'): sys.exit('Install Apache Groovy and Java; ensure groovy is on PATH. See README.')
    if '--trust-local-scripts' not in sys.argv: sys.exit('This runner executes trusted code with local permissions. Start with --trust-local-scripts only if you accept that risk.')
    print(f'Local trusted-script runner: http://127.0.0.1:{PORT}/#playground (Ctrl+C to stop)',flush=True)
    http.server.ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
