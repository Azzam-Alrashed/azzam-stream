# Tells the ring page how long ago you last pressed a KEY (mouse movement is ignored).
# macOS answers this through CoreGraphics; reading it needs no permission.
import ctypes, ctypes.util
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

cg = ctypes.CDLL(ctypes.util.find_library('CoreGraphics'))
since = cg.CGEventSourceSecondsSinceLastEventType
since.restype = ctypes.c_double
since.argtypes = [ctypes.c_int, ctypes.c_uint32]
HID_SYSTEM_STATE, KEY_DOWN = 1, 10

count = cg.CGEventSourceCounterForEventType
count.restype = ctypes.c_uint32
count.argtypes = [ctypes.c_int, ctypes.c_uint32]

def idle_ms():
    return int(since(HID_SYSTEM_STATE, KEY_DOWN) * 1000)   # ms since your last key press

class H(BaseHTTPRequestHandler):
    def do_GET(self):
        # /keys = total key presses so far (for the combo counter); / = ms since last key
        body = str(count(HID_SYSTEM_STATE, KEY_DOWN) if self.path.startswith('/keys') else idle_ms()).encode()
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a): pass

# One thread per connection, so a stalled browser connection can't freeze the combo.
ThreadingHTTPServer(('127.0.0.1', 8766), H).serve_forever()
