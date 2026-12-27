#!/usr/bin/env python3
"""Reads the book on the desk by itself: every page stays for a minute, from page 4 to the last one, then the book closes.

    python3 retro/pc.py --live --stable --chat ~/.cache/retro-pc/book-chat.json
    python3 retro/read_book.py                  from the start
    python3 retro/read_book.py 40               goes on from page 40
    python3 retro/read_book.py --book hacking   the other book; the page must show it too: stream.html?book=hacking, or live.py scene book "" hacking
    python3 retro/read_book.py 40 --seconds 30  another speed; 80 at most, because the book closes after 90 seconds without an order

It sends the same order a viewer can write, "page 40". The viewers' own messages are passed on too, so their orders still work.
Two pages are open at a time, so the paper goes over at every second order.
"""
import argparse, json, os, pathlib, time

CHAT = pathlib.Path(__file__).resolve().parent.parent / 'chat.json'         # written by chat/reader.js
OUT = pathlib.Path.home() / '.cache/retro-pc/book-chat.json'                 # what pc.py reads instead
FIRST, LAST = 4, {'systems': 111, 'hacking': 69}                            # every book opens at 4; js/pages.js and js/hacking-pages.js end here


def viewers():
    """The viewers' messages, or None while the file is half written."""
    try:
        return json.loads(CHAT.read_text('utf-8'))
    except (OSError, ValueError):
        return None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('page', nargs='?', type=int, default=FIRST)
    ap.add_argument('--seconds', type=float, default=60)
    ap.add_argument('--book', choices=LAST, default='systems')
    args = ap.parse_args()
    last = LAST[args.book]
    if not FIRST <= args.page <= last or not 5 <= args.seconds <= 80:
        ap.error(f'the page is {FIRST} to {last}, the seconds 5 to 80')

    out, number = [], int(time.time())                                      # numbers only go up, even when this is started again
    seen = max((m['id'] for m in viewers() or []), default=0)               # older messages are not done again

    def send(text):
        nonlocal out, number
        number += 1
        out = (out + [{'id': number, 'text': text}])[-30:]
        part = OUT.with_suffix('.part')
        part.write_text(json.dumps(out), 'utf-8')
        os.replace(part, OUT)                                               # never half written for pc.py

    page, due = args.page, time.monotonic()
    while True:
        if time.monotonic() >= due:
            if page > last:
                send('!close')
                return print('the end', flush=True)
            send(f'!page {page}')
            print(f'{time.strftime("%H:%M:%S")}  page {page} of {last}', flush=True)
            page, due = page + 1, due + args.seconds
        messages = viewers()
        if messages is not None:
            newest = max((m['id'] for m in messages), default=0)
            if newest < seen:                                               # the chat reader started again
                seen = 0
            for message in messages:
                if message['id'] > seen:
                    send(message['text'])
            seen = newest
        time.sleep(0.5)


if __name__ == '__main__':
    main()
