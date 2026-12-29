# Versions

Tingdong is about understanding by ear, so every version is named after a word that sounds like what it means, in the order of the pinyin alphabet. The number says what changed. The name is easier to remember, and it is a word learned.

| Number | Name | | |
|---|---|---|---|
| **0.1** | **Dida** 滴答 dīdā | tick-tock | The first release |
| 0.2 | Guagua 呱呱 guāguā | a frog | Easier to live with |
| 0.3 | Haha 哈哈 hāhā | laughing | Better English |
| 0.4 | Huahua 哗哗 huāhuā | running water | Course and captions together |

After that: Miaomiao 喵喵 (a cat), Pengpeng 砰砰 (knocking), Wangwang 汪汪 (a dog), Wengweng 嗡嗡 (a bee).

## The number

`major.minor.patch`, as in [Semantic Versioning](https://semver.org).

- **Patch**, 0.1.1: only fixes. It keeps the name.
- **Minor**, 0.2.0: something new. It takes the next name.
- **Alphas**, `0.1.0-alpha.1`: for looking at and trying out. Things are missing, and the changelog says which.
- **Candidates**, `0.1.0-rc.1`: complete, and only waiting for real phones.

Android also wants a whole number that only goes up: major × 1000000 + minor × 10000 + patch × 100, plus the alpha's number, or 50 and the candidate's number, or 99 for the release itself.
So 0.1.0-alpha.1 is 10001, 0.1.0-rc.1 is 10051 and 0.1.0 is 10099.
