# Rigside: an iPhone editor for the FM9

**Open it:** https://jaysuchanun.github.io/rigside/ (add `?demo` to try it without an FM9)

`docs/` is the published page. It keeps a copy for offline use after the first visit.
This is an early version: reading has been checked on a real FM9 (firmware 13.00); block editing has been
tried on one; changing global settings has only been checked against the built-in simulator. Global settings apply to every
preset and "Discard edits" does not undo them: use "Undo changes" on the same screen before you close it.

## Cable
The FM9 has a square USB-B socket. Use a USB-B to USB-C cable into a USB-C iPhone (15 or later),
or the normal USB-B to USB-A cable plus a USB-A to USB-C adapter. Close FM9-Edit on the computer first.

## On this Mac (quickest check)
Run `python3 -m http.server 8917 --directory dist`, open http://localhost:8917 in Chrome, and allow MIDI.

## On iPhone
Safari and Chrome on iPhone cannot use USB MIDI. Two ways round that:

1. **Web app in a MIDI browser (no reinstalling).** Install MIDIWeb Browser from the App Store, then open
   https://jaysuchanun.github.io/rigside/ in it. Allow MIDI and SysEx if asked. Reload the page to get a new version.
2. **Rigside app (opens without internet).** Needs a Mac with Xcode: open `ios/Rigside.xcodeproj`, choose your Apple ID
   under Signing & Capabilities, pick your iPhone and press Run. With a free Apple ID the app stops opening after 7 days
   and has to be run from Xcode again; with a paid Apple Developer account it lasts a year.
   The app carries its own copy of the editor and, when online, downloads the published page for its next launch,
   so changes to the editor itself need no reinstall.

## Changing it
Edit `src/`, then run `python3 build.py` and `node test/run.js`. `test/mac-harness.swift` runs the page in WebKit against a connected FM9 with every write blocked.
