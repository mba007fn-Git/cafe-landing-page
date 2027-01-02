# Weekly content for Travel Lab

`weekly.json` holds the idioms and the "Hidden places" issues. The lesson page reads it when it opens, so new content arrives without touching the lessons. If the file is missing or fails the check, the page shows the copy it already carries.

This file is public. Put only our own writing in it, and no personal data.

## Each week

1. Add 5 idioms at the **end** of `idioms`: 3 English, 2 from Chinese, Japanese, Korean or Spanish, in turn.
2. Add 1 place to the issue of the current month. The first update of a month starts a new issue at the top of `issues`.
3. Set `updated`, and `added` or `checked` for each new item, to the day of the check.
4. Run `node travel-lab/check-weekly.js travel-lab/weekly.json <live copy>`.
5. Open a pull request. A person reads it and decides whether to publish.

## Idioms

- Never move, remove or rename an idiom: a learner's record points at its position.
- Check the meaning in a dictionary. Write the meaning and the example yourself; do not copy from books, apps or sites.
- Nothing rude, sexual, political or aimed at a group of people. Children use this page too.

## Places

A place can go in only if all of these hold.

- An international or public body reviewed it and selected or awarded it (for example UN Tourism Best Tourism Villages, PATA awards, ASEAN tourism awards). Open the source and read it.
- It is not already famous abroad.
- No current government advisory tells people to avoid the area. Check at least two governments.
- Every fact on the card is stated in a linked source. When something could not be confirmed, such as lodging, the card says so.
- No photos without a licence. No prices: they change.
- No advertising. A coupon or a partner is shown only under a real agreement, and the card says it is a partnership.

Once every three months, open the sources of the older places again. Correct or remove what has changed and update `checked`.

## Shape

| Field | Meaning |
|---|---|
| `lang` | language of the idiom (`en zh ja ko es`) or of the place (`ko ja en es zh vi th ms`) |
| `mean`, `exMean`, `names`, `why`, `do`, `stay` | the same text in `ko ja en es zh` |
| `rom`, `exRom` | reading in Latin letters; empty for English and Spanish |
| `award` | `by` and `year` |
| `sources` | `name` and `https` link, at least one |
| `phrases[].clip` | a built-in recording, only for Thai, Vietnamese and Malay; leave it out if there is none |

The characters `< > & " \` and the backtick are not allowed in any text.
