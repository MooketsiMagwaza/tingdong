# Dev log

## Two halves

It began as a course: Manman 慢慢, "little by little", a path through the words of HSK 1 and 2. The captions came after it, to hear those words where people really use them. They already share a dictionary, which is why words from the course are in peach.

The captions were the first to be put on GitHub. The pages here first described them as if they were the whole app. They are not: Tingdong is the course and the captions.

## Where the captions started

The first idea was a box on the laptop, over Douyin in a browser. The phone is where the scrolling happens, so it became an Android app before the laptop version was written.

It was called Tingting 听听 at first, "have a listen". 听懂 says what the app is for: not hearing, but understanding what you hear.

## Can it hear another app at all?

Android lets an app refuse to be recorded, and then the whole idea falls apart. The settings files inside the Douyin and RedNote apps don't refuse. They could still do it for a single video, so Tingdong watches for perfect silence while something is playing and offers the microphone.

Being allowed to listen takes the same permission as recording the screen. Android's warning about passwords and photos is frightening for an app that only wants the sound. The main screen now says that before Android does.

## Choosing the ears

The model is a streaming one from June 2026 that writes Chinese and English with punctuation, half a second behind the speaker. On the laptop it got 36 of 40 lines from my course exactly right and ran about ten times faster than real time. Those were clean recordings. Two of the four mistakes were 他 where it should have been 她 or 它. All three sound exactly the same.

## Cutting speech into sentences

Waiting for a pause is the easy way, and people in short videos don't pause. So a sentence is taken as soon as its full stop has something after it, and a long one is cut at a comma.

## First run

Until 29 December everything had been built and tested in pieces, and never run. On an emulator with Android 16 it worked the first time: a stand-in video app played a clip, and Chinese and English appeared above it. Running it also showed what no test had:

- A line can begin with a comma, when the words before it fill the row.
- Android's own three navigation buttons are white on cream, which is to say invisible, on the main screen.
- 星期三 is written *Xīngqīsān*, with a capital, because the dictionary treats days as names. 礼拜二 comes out as *Lǐbàièr*, without the apostrophe it needs.

## Going public

Reading the code as a stranger would turned up three things. The app wrote every sentence it heard to Android's log, in release builds too. "Nothing leaves your phone" was not quite true, because Google's translation library reports technical data. It now says that the sound never does. And the test clip used a voice I had no clear right to pass on, so it is now one of the speech model's own examples.

The model is too big for Git. `tools/fetch.sh` downloads it and checks that it is the same file, byte for byte.

## Pictures that are the app

The pictures in the README are the real screens, drawn by the tests over a painting of a noodle stall. The first ones had a stall made of flat shapes, which looked like a different app from the course; now every picture is painted to one brief. Two of them need a tap, and the taps did nothing. Compose only answers taps in the first test of a process: after that its clock waits for a frame that never comes. The test with the taps now has a process of its own.

## The course grows up

On 30 December the course went from a path with flashcards to everything I need for HSK 1 and 2 by myself. Three things came out of testing it:

- A quiz that adapts was too polite. It asked about thirty easy questions before it dared a hard one. It now learns faster from each answer.
- A missed question came back until it was right, with its answers in the same places. Something that cannot hear, like my test script, never got out. Now it comes back twice, shuffled, and then waits on the list of mistakes.
- 前 and 前面 were offered for the same English. Words that could both be right no longer share a question.

The human voices for single syllables are free to pass on. The voices for words and sentences are still not, and the course stays out of this repository until they are.

## White on cream

The first run showed three white buttons on a cream screen. Asking Android for dark ones was the obvious fix, and it changed nothing: the emulator draws them white whatever an app asks, over its own Settings too. So the buttons now get a dark strip of their own, and gestures, which have no buttons, get none.

## A page that lets you try

The website was meant to describe the app. It says more by letting people do a little of it: five questions, six characters to write, and a box of captions whose words can be tapped.

It needed voices that may be passed on. Kokoro, an open speech model, reads Chinese well enough that the app's own speech model understands what it says. That is also how each voice was chosen: the ones it misheard were left out.

## Still open

A real phone. Everything above happened on a laptop and an emulator, with clean speech. The [issues](https://github.com/MooketsiMagwaza/tingdong/issues) say what to try first.

## One app

The course moved in on 30 December. It stayed a web app: building it again for Android would have meant writing every lesson twice. The first time it opened on the phone there was a brown strip under every page. A WebView that isn't told its height is as tall as whatever is in it, so "as tall as the screen" meant nothing there.

A word saved from a video now turns up among the flashcards with its line. That was the reason for having two halves at all.

## Shrinking it

The app went from 250 MB to 53 before the course and its sounds came in. Most of that was the speech model, which is now fetched once. The test that breaks the connection halfway found that a cut can look exactly like the end of the file, and that the half file was then thrown away as damaged.

Removing unused code broke the translator. It looks for its own parts by name, and to the tool that removes code they looked unused. Only starting the release build showed it.

## Which words first

The HSK lists put 在, 这 and 说 late, though hardly a sentence does without them. Measured against film subtitles, the first unit covers 16% of what people say, eleven units 35%, and all 25 units 50%. The path keeps the order of the lists, because the lessons build on each other. The flashcards don't have to, so they start with what is said most.

## Voices

The first clips came from a Microsoft voice through an unofficial door, fine for learning at home but not to be passed on. Every clip was made again with Kokoro, which is open. The captions' own speech model wrote down what it heard, and a clip it got wrong was made again with another pace or voice. That catches a wrong word but not a tone that is slightly off, so the shortest words, where the tone is everything, are recordings of a person.

## Marking my own course

With the course complete I had it audited twice, once as a teacher would and once as somebody holding the phone. Both found things the tests had been happy with.

The worst was in the numbers. Choosing 买 from four English words raised the same score as writing it from nothing, so the chart said "known" for words I could only recognise. A word now has three scores. In a simulation with learners whose real level is set beforehand, the estimate ends up close to the truth or a little below it.

The daily plan never mentioned characters that were due. A miss in a quiz did not reach the flashcards. A third tone before another third tone was marked wrong when you answered what you had just heard. Pressing Back on an open sheet left the whole lesson.

Some advice I did not take. Writing fewer characters from memory would be quicker, but learning all of them is the point for me.

## Telling tones

I wanted the course to say which tone was wrong. The plan was to measure what each tone looks like on clips made by the speech model in ten voices, then compare. It caught half of the wrong tones, and I thought the method was bad.

It was the clips. Asked for 名 on its own, a rising tone, the made voices often fall. The course had been teaching from the same voice. The collection its recorded syllables came from also has 8,596 words said by a person, so the shapes are now measured on those, and 232 words of the course are now heard from a person too.

The rest was in following the pitch. A voice that falls fast or creaks at the bottom of a third tone loses its pitch for a moment, and that is exactly where the tone is. Looking for the smoothest way through several guesses, instead of trusting the best guess for each moment, found most of it again.

On words it had not learned from it now accepts 94 right tones in 100 and catches about 80 wrong ones in 100. I chose the balance on purpose: being told off for a tone you said well is worse than a mistake that slips through.

## The wrong tones were mine

A friend who tried the course loved the look and wouldn't use it: some words had the wrong tone, and hearing them again and again would teach them wrong. They were right.

There were two mistakes. The speech model was given characters and worked out the tones by itself, one character at a time. 很长 came out with the *zhǎng* that means to grow, 朋友 lost its light ending, and 很好 kept two low tones that nobody says. In 454 of 1,161 lines at least one tone it was told differed from what people say. The course knows its own pinyin, so the voice is now told exactly that.

That changed almost nothing. With exact tones the course's own tone check still heard only 68 in 100 as right, where it hears 95 in 100 for a person. I first suspected the check, but a second program for measuring pitch drew the same picture: the voice dropped at the end of nearly every clip, so a high level tone ended like a falling one.

The model has a hundred Chinese voices, and I had chosen by whether the words were understood, never by the tones. The voice I used most got 34 in 100 right. The best ones get between 80 and 90. Those speak now, and a short line whose tones are heard wrong is said again.

On 103 short lines the check now hears 92.5 tones in 100 as right, where the old recordings of the same lines got 68.9. That flatters it a little, because the same check chose the best take. Longer sentences it cannot judge, and a computer voice is still not a person, so the app says which one you hear and links to people saying the word.

The check had been in the project for days. I had only ever pointed it at the learner.
