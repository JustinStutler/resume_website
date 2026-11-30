# Implementation log

## 2026-11-30

- Reversed the five timeline stops and expanded navigation institution names.
- User confirmed Milton High School dates as 2014–2018; updated the public record
  and timeline. Updated Kennesaw State attendance to 2019–2021 as instructed.
  The older course-history source lists only Spring/Fall 2020 course details;
  those selected terms are not used as the full attendance range.
- Verified GPA figures against `Portfolio_Website_Vault/sources/courses.md`:
  UNG 2.75 term GPA, KSU 3.75 institutional GPA, USF undergraduate 3.67 overall
  and 3.85 USF coursework GPA. Resume and personal-background records corroborate
  KSU and USF overall figures. No graduate or high-school GPA was found; removed
  N/A placeholders rather than estimating values.
- Rewrote each public academic record with concise program, dates, honors,
  coursework and project information. Removed brief-attendance commentary,
  relocation narrative, and repeated statements about interest in AI.
- Rendered all remaining record sections inline, including graduate GRE scores;
  removed full-academic-record links and collapsed highlight disclosures.
- Regenerated the wiki index so search and summary previews reflect corrections.
- Corrected Windows encoding/newline issues caught by index generation and diff
  validation. Final index generation and whitespace checks pass.
- Browser confirmed five inline detail sections, newest-first ordering, no record
  links, and the four correctly labeled GPA entries. Inspected sidebar shortcut
  navigation and card rendering. All four selection/asset tests pass.
- Release is 1.2.0, timeline module 1.2.0, academic-facts module 1.1.0. Existing
  checkbox IDs and user selections remain compatible. No deployment performed.
