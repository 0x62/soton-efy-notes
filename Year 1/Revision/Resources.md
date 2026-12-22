---
title: "Resources"
permalink: y1/revision/resources
---

## Past Papers

- [Download the past papers and worked mark schemes (ZIP)](../../Attachments/Revision-Resources/past-papers.zip): 12 papers for Maths, Circuits and Digital Systems, including predecessor modules. Each paper has a matching answer PDF with worked solutions and suggested marks. The schemes are unofficial.

## Formula Sheets

- **Maths · ELEC1310:** [Formula sheet (PDF)](../../Attachments/Revision-Resources/Maths-Formula-Book-A4.pdf)
- **Circuits · ELEC1311:** [Formula sheet (PDF)](../../Attachments/Revision-Resources/Circuits-Formula-Book-A4.pdf)
- **Programming · ELEC1312:** [Revision sheet (PDF)](../../Attachments/Revision-Resources/Programming-Revision-A4.pdf)
- **Digital Systems · ELEC1313:** [Revision sheet (PDF)](../../Attachments/Revision-Resources/Digital-Systems-Revision-A4.pdf)

Want to customise the sheets? [Download the editable LaTeX sources (ZIP)](../../Attachments/Revision-Resources/Revision-Sheet-LaTeX.zip).

## Anki Decks

[Anki](https://apps.ankiweb.net/) is a flashcard app that schedules harder cards more often and spaces out cards you already know. Download an `.apkg` file and import it in Anki using **File → Import** ([Anki import guide](https://docs.ankiweb.net/manual/importing/packaged-decks)).

- [Maths Core (328 cards)](../../Attachments/Revision-Resources/Maths-Core.apkg)
- [Maths Full](../../Attachments/Revision-Resources/Maths-Formula-Sheet.apkg)
- [Circuits Core](../../Attachments/Revision-Resources/Circuits-Core.apkg)
- [Circuits Full](../../Attachments/Revision-Resources/Circuits-Formula-Sheet.apkg)

**Maths Core** covers only the solid-grey and hatched parts of the Maths formula sheet. Start with the solid material (`tag:sheet::solid`), then try the related material (`tag:sheet::hatched`). **Circuits Core** prioritises past-paper and syllabus material, with Foundation Year refreshers and circuit schematics. **Full** covers the formula sheets more broadly, including less common formulas and extra variants. The decks overlap and import separately; start with Core if you have limited time.

Updating an older Maths Core import? Back up your collection, then import with **Update notes → Always** and **Import any learning progress** off to keep the review history for retained cards. Anki leaves removed cards in place. In Browse, `deck:"Maths Core" tag:scope::approved-sheet-v2` should show the 328 current cards. If you imported the previous Core in full, `deck:"Maths Core" -tag:scope::approved-sheet-v2` finds the 28 obsolete cards. Check the results before deleting anything; a fresh import needs no cleanup.

Core cards can be filtered by tags such as `kind::formula`, `kind::application`, `kind::theory`, `kind::problem` and `kind::link`. The Circuits schematics are tagged `style::section-a`.
