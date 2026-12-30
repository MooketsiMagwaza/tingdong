# Privacy and security

Tingdong asks for permissions that could be misused, so this page says what each is for, what is kept and what leaves the phone.

## What it asks for

| Permission | Why |
|---|---|
| Audio | Android asks for it even to hear another app. The microphone itself is used only after you tap **Use the microphone** |
| Sharing the screen | Android's only way to let one app hear another. Tingdong opens the sound and never creates the part that would receive pictures |
| Floating over apps | The box |
| Notifications | "Tingdong is listening", with a stop button |
| Internet | The speech model, once, from GitHub. The English pack, once, and Google's translation library, see below |

It stops hearing when you tap stop, stop sharing the screen, or end it from the notification.

## What leaves the phone

- **Not the sound, the Chinese or the English.** Recognition, the dictionary and translation all run on the phone.
- **GitHub** sees that a phone fetches the speech model, the way any website sees who loads a file. It happens once.
- **Google's ML Kit**, which translates, downloads its language pack from Google and reports technical data such as the device model, app version and performance. Google says [what it collects](https://developers.google.com/ml-kit/android-data-disclosure).
- **Saved words** are part of Android's own backup if you have that turned on. Whether that should stay is [an open question](https://github.com/MooketsiMagwaza/tingdong/issues).
- **What you send yourself**, with **send** on the main screen.

There is no account, no server of mine and no analytics of mine.

## What is kept

| Kept | Where | How long |
|---|---|---|
| Sound | Nowhere. A few seconds pass through memory | |
| The last 30 lines | Memory | Until you start again or Android closes the app |
| Words and lines you save | The app's private storage | Until you remove them |
| Where the box was | The app's private storage | Until the app is removed |

A debug build writes the lines it hears to Android's log, to make testing possible. A release build does not.
