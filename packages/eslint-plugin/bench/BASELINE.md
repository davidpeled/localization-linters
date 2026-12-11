# Rule performance baseline (2026-12-11, 8 rules)

Node v24.13.0, 3 timed run(s) per case after one warm-up, medians. Times are totals for the whole repository. Measured on macOS (Apple silicon); GitHub's ubuntu-latest runners measured about 1.8 times slower. Every rule is on, including the opt-in `no-dynamic-translation-keys`, and `translation-key-exists` reads the generated translation file. The generated components and templates hold about 0.3 translation keys per line (the example apps hold 0.1 to 0.3), plus a date per member. Re-run with `npm run bench` and compare.

| Case                             | Files |  Lines | Wall (ms) | Parse (ms) | Rules (ms) | Rules ms / file | Rules ms / 1k lines | Reports |
| -------------------------------- | ----: | -----: | --------: | ---------: | ---------: | --------------: | ------------------: | ------: |
| generated 100 files x 80 lines   |   100 |   8034 |       262 |        191 |        9.4 |           0.094 |               1.166 |       0 |
| generated 1000 files x 80 lines  |  1000 |  80334 |      2307 |       1621 |       72.7 |           0.073 |               0.904 |       0 |
| generated 5000 files x 80 lines  |  5000 | 401667 |     11571 |       7939 |      382.5 |           0.077 |               0.952 |       0 |
| generated 1000 files x 400 lines |  1000 | 402334 |     10873 |       7860 |      301.5 |           0.302 |               0.749 |       0 |

## Time per rule (ms)

| Case                             | no-dynamic-translation-keys | no-hardcoded-date-pattern | no-hardcoded-jsx-text | no-hardcoded-template-text | no-manual-date-formatting | require-explicit-locale | translation-key-exists | translation-key-format |
| -------------------------------- | --------------------------: | ------------------------: | --------------------: | -------------------------: | ------------------------: | ----------------------: | ---------------------: | ---------------------: |
| generated 100 files x 80 lines   |                        2.84 |                      1.12 |                  0.78 |                       1.03 |                      0.43 |                    0.69 |                   1.84 |                   0.71 |
| generated 1000 files x 80 lines  |                       17.80 |                      8.43 |                  6.09 |                       8.32 |                      3.53 |                    5.99 |                  16.72 |                   5.92 |
| generated 5000 files x 80 lines  |                       97.73 |                     39.84 |                 27.23 |                      44.02 |                     17.02 |                   28.06 |                  83.33 |                  28.12 |
| generated 1000 files x 400 lines |                       88.19 |                     23.81 |                 31.29 |                      38.77 |                      6.92 |                    7.70 |                  66.05 |                  25.59 |
