# AI – prompts and prompt tests

LifeLink AI uses Google Gemini for two jobs. The code is in [`backend/src/ai/`](../backend/src/ai/); this folder holds the prompts it loads.

```
ai/
├── prompts/
│   ├── parse-request/     # free text → request form
│   └── rank-donors/       # donor shortlist → score and reason
│       ├── system.v1.md   system.v2.md   system.v3.md   # tested versions, v3 is used
│       ├── user.md                 # {{placeholders}} are filled by the backend
│       └── expected-output.json
└── tests/
    ├── cases.json         # test messages with the correct answers
    └── results.json       # last results with full AI outputs
```

The version in use is set in `backend/src/ai/config.js` (`PROMPT_VERSION`). When deploying, keep this folder next to `backend/`, or set `AI_PROMPTS_DIR`.

## Prompt test results

Model `gemini-3.5-flash-lite`, 31 December 2026, same schema for every version.

| Version | Form filling (10 messages) | Donor ranking (3 situations) |
|---|---|---|
| v1 – one instruction | 46/54 checks, 4/10 fully correct | 18/21 checks, 0/3 fully correct |
| v2 – role and basic rules | 48/54 checks, 6/10 fully correct | 17/21 checks, 0/3 fully correct |
| **v3 – exact field rules, no guessing, examples** | **54/54 checks, 10/10 fully correct** | **21/21 checks, 3/3 fully correct** |

v1 and v2 turned "A group" into "A+". v3 leaves it empty and the requester is asked. The set is small, so add a case whenever a real message goes wrong.

Run again from `backend/` (in parts, because the free tier limits calls per minute):

```bash
npm run ai:test -- parse v3
npm run ai:test -- rank
```
