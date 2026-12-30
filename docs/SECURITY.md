# Privacy and security

Tingdong asks for permissions that could be misused, so this page says what each is for, what is kept and what leaves the phone.

## What it asks for

| Permission | Why |
|---|---|
| Audio | Android asks for it even to hear another app. The microphone itself is used only after you tap **Use the microphone** in the captions, or record yourself in the course |
| Sharing the screen | Android's only way to let one app hear another. Tingdong opens the sound and never creates the part that would receive pictures |
| Floating over apps | The box |
| Notifications | "Tingdong is listening", with a stop button |
| Internet | The speech model, once, from GitHub. The English pack, once, and Google's translation library, see below. The headlines, footage and lesson videos in the course |
| Network state, running in the background, starting after a restart | So the speech model downloads on Wi-Fi only, unless you allow mobile data, and goes on by itself after a break. Nothing else runs that way |

It stops hearing when you tap stop, stop sharing the screen, or end it from the notification.

## What leaves the phone

- **Not the sound, the Chinese or the English.** Recognition, the dictionary and translation all run on the phone.
- **GitHub** sees that a phone fetches the speech model, the way any website sees who loads a file. It happens once.
- **Google's ML Kit**, which translates, downloads its language pack from Google and reports technical data such as the device model, app version and performance. Google says [what it collects](https://developers.google.com/ml-kit/android-data-disclosure).
- **Wikipedia, Wikimedia and YouTube** are asked for headlines, street footage and lesson videos when you open those pages of the course, and only then. They see that somebody asked.
- **Saved words and your progress** are part of Android's own backup if you have that turned on, [so that a new phone doesn't mean starting again](decisions/06-saved-words-in-the-backup.md).
- **What you send yourself**, with **send** in the captions or **Save a copy of my progress** in the course.

There is no account, no server of mine and no analytics of mine.

## What is kept

| Kept | Where | How long |
|---|---|---|
| Sound | Nowhere. A few seconds pass through memory | |
| The last 30 lines | Memory | Until you start again or Android closes the app |
| Words and lines you save | The app's private storage | Until you remove them |
| Your progress in the course | The app's private storage | Until the app is removed |
| Recordings of yourself | Memory | Until you leave the page |
| Where the box was | The app's private storage | Until the app is removed |

A debug build writes the lines it hears to Android's log, to make testing possible. A release build does not.
