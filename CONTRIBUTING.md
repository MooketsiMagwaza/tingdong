# Contributing

Public issues are open to bug reports and feature requests. For vulnerabilities, follow the [security policy](SECURITY.md).

By submitting a contribution, you agree to license it under the [MIT License](LICENSE). Include the source and licence of any third-party material.

1. Open an issue first if the change is more than a fix.
2. Fork the repository and branch from `develop`. Use a short name such as `fix/pinyin-apostrophe`.
3. Run the checks in [Testing](docs/TESTING.md).
4. Open a pull request into `develop`, with a picture if anything looks different.

## How a change moves

1. **An issue** says what is wrong and how to tell that it is done.
2. **A short branch from `develop`**: `feat/`, `fix/` or `docs/`, one subject each.
3. **One commit for each step** that stands by itself. The message says what is different for whoever uses it.
4. **The checks** in [Testing](docs/TESTING.md). Look at the pictures.
5. **The words that go with it**, on the same branch:

   | Changed | Write it in |
   |---|---|
   | What a user sees or can do | [Changelog](CHANGELOG.md), under the version that is not out yet |
   | Something learned the hard way | [Dev log](docs/DEVLOG.md), under its subject |
   | What is kept or sent | [Privacy](docs/SECURITY.md) |
   | A box that is now true | [Roadmap](ROADMAP.md) |

6. **A merge commit into `develop`**, then wait until GitHub is green.
7. **`develop` into `main`** as [Releasing](docs/RELEASING.md) says, never straight from a branch.

A check that needs a real phone is not done until somebody did it.

## Rules

**Commits** follow [Conventional Commits](https://www.conventionalcommits.org): `fix: put the apostrophe in Xī'ān`.

**Branches.** `main` always works and moves only for a version, which is tagged there. `develop` is where finished branches come together.

**Words on screen** are short, plain and in sentence case. When something is missing, say why, and what to do.

**Data.** Never log or store what was heard in a release build, and never send it anywhere.

**Pictures** use the drawn video and made-up lines. No real videos, people or app screens.
