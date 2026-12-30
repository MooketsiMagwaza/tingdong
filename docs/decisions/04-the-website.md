# 4. The website is built from these pages

**Decided:** the website is made with Astro, lives in `site/` and reads its documentation from the Markdown in this repository. It loads nothing from another host.

A second copy of the documentation would soon say something else than the first. And a page about an app that sends nothing anywhere should not send its visitors to anybody either.

The lesson on the home page is a small one, made for the page. Its sentences are spoken by [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh), a voice whose licence lets it be passed on. The voices in the course itself [do not have that yet](../../ROADMAP.md).

**The price:** a change to a document can break a link on the site, so the checks follow every link.
