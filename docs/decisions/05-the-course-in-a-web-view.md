# 5. The Android app shows the web course

**Decided:** the course stays a web app, in `course/`. The Android app carries the built course in its own files and shows it in a WebView. The captions stay native.

The other way was to build every screen again in Compose. That would have felt a little more at home on the phone, and would have meant writing each lesson, game and chart twice, or giving up the course on a laptop.

The files are served by the app under a made-up address that Google reserves for this, so the page works without a network and keeps its progress when the app is updated. The course asks the app for four things: the words saved in the captions, to open the captions, to say a word that has no recording, and to send a copy of the progress to another app. Frames from other sites, like a video, could call the same bridge, so every call must carry a word that only the course was told.

**The price:** the course draws itself with whatever WebView the phone has.
