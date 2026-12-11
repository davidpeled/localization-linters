# Rule performance baseline (2026-12-11, 8 rules)

Node v24.13.0, 3 timed run(s) per case after one warm-up, medians. Times are totals for the whole repository. Measured on macOS (Apple silicon). Every rule is on, including the opt-in `no-dynamic-translation-keys`, and `translation-key-exists` reads the generated translation file. The generated code is dense on purpose: almost every line holds a translation key and a date, so these numbers are an upper bound for real apps. Re-run with `npm run bench` and compare.

| Case                             | Files |  Lines | Wall (ms) | Parse (ms) | Rules (ms) | Rules ms / file | Rules ms / 1k lines | Reports |
| -------------------------------- | ----: | -----: | --------: | ---------: | ---------: | --------------: | ------------------: | ------: |
| generated 100 files x 80 lines   |   100 |   8000 |       384 |        253 |       20.5 |           0.205 |               2.558 |       0 |
| generated 1000 files x 80 lines  |  1000 |  80000 |      3709 |       2539 |      224.5 |           0.224 |               2.806 |       0 |
| generated 5000 files x 80 lines  |  5000 | 400000 |     18851 |      12950 |     1122.9 |           0.225 |               2.807 |       0 |
| generated 1000 files x 400 lines |  1000 | 400000 |     19435 |      13761 |     1163.7 |           1.164 |               2.909 |       0 |

## Time per rule (ms)

| Case                             | no-dynamic-translation-keys | no-hardcoded-date-pattern | no-hardcoded-jsx-text | no-hardcoded-template-text | no-manual-date-formatting | require-explicit-locale | translation-key-exists | translation-key-format |
| -------------------------------- | --------------------------: | ------------------------: | --------------------: | -------------------------: | ------------------------: | ----------------------: | ---------------------: | ---------------------: |
| generated 100 files x 80 lines   |                        4.35 |                      1.57 |                  1.51 |                       1.57 |                      0.77 |                    0.77 |                   6.64 |                   3.50 |
| generated 1000 files x 80 lines  |                       46.11 |                     12.99 |                 11.25 |                      12.37 |                      6.44 |                    5.57 |                  86.58 |                  45.18 |
| generated 5000 files x 80 lines  |                      241.77 |                     72.01 |                 61.91 |                      60.47 |                     31.46 |                   29.35 |                 437.05 |                 193.81 |
| generated 1000 files x 400 lines |                      269.40 |                     66.61 |                 83.87 |                      63.90 |                     30.91 |                   27.47 |                 386.87 |                 228.26 |
