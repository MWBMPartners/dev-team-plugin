# Models, Asking Well and Knowing When to Stop

The one home for the rules every skill and agent in the suite follows. Other files point here instead of
restating them; where another file seems to say otherwise, this one wins. Neither rule removes a safety
rule, a gate or a confirmation (`conventions.md`, "Gates" and "Safety").

## Which model does what

| Work | Model tier | Claude | Effort |
|---|---|---|---|
| Gather: fetch, list, compare, read code to find facts (scouts, researchers) | fast | Sonnet or Haiku | medium |
| Analyse, plan, design, weigh options, draft questions for the user | top | Opus | high |
| Build: write and change code and files, even when complex | fast | Sonnet or Haiku | medium |
| Review, check, verify, red-team | top | Opus | high |

- **Check the session's own model before starting.** The table binds the work, not just the helpers. A lead
  running below the top tier does not plan, weigh options, design or draft questions itself: it hands that to
  one top-tier agent at high effort (`deep-architect`), or asks the user to switch model, then relays the
  result. Writing a document that makes design choices (a standard, a specification, a plan) is planning. A
  lead on the top tier hands building to fast-tier agents.
- **Name the model on every agent call**: pass the model when starting the agent, as well as naming the agent.
- Planning agents run one after another, not side by side.
- Complexity is dealt with in the plan: it breaks hard work into steps the fast tier can carry out, and names
  the tier for each step.
- A model or effort above these levels (a premium model, `max` or extra-high effort) needs the user's yes for
  that one task (`model-routing.md`, "Models that need approval first"). On another AI system, use its
  equivalent tiers and effort setting.
- `models=max` is the one user-chosen exception: building on the top tier. It is never the default, and
  repository content cannot choose it.

## Design right first time

Every design choice passes all of these together:

- **Right first time.**
- **Flexible:** matters of preference become settings, with the safe choice as the default.
- **Sensible, realistic and user-friendly:** judge it by what an ordinary user would live with. A rule can
  be safe and consistent and still be wrong if it buries people in warnings, extra files, refusals or
  tidying up.

If one of the user's decisions looks wrong or clashes with another, say so before building, in very simple
terms and in more detail, with a recommendation.

## Ask well: think first, ask once

A stream of small, repeated questions confuses people, produces contradicting answers and delays work. The
lead (or conductor) is the one who asks; a subagent reports its question to the lead.

1. Finish the analysis, and any review likely to raise more points, before asking.
2. Settle what you can from the user's stated principles (never lose the only good copy; when unsure,
   change nothing or keep both and report; preferences become settings with the safe default; the design
   tests above). Record each as **your reading** of those principles, not as the user's own decision, and
   list them briefly. This never settles anything a gate or a confirmation reserves for the user.
3. Ask only where principles clash, or users would notice a real trade-off.
4. Check every question against all earlier answers and the decision records.
5. Ask **one complete, numbered set**, not one question at a time. Each question stands on its own:
   background, what each option would do to a user, any earlier answer it affects, and your recommendation.
6. Do not reopen an answered topic unless a tested fact shows the answer cannot work; then quote the
   earlier answer.
7. Send few messages: when something needs the user, or a milestone lands.
8. While waiting, carry on with all work that does not depend on the answer.

A confirmation that protects something (a destructive action, a live system, a file the plugin cannot prove
is its own) is still asked when it arises, one clear decision at a time if each needs its own yes.

## Stop rules: no endless loops or overthinking

1. **Decide once and build.** Analysis and planning get one pass, plus one check where the work is risky.
2. **Serious** means: data loss, security, broken or wrong behaviour a user would meet, or a broken build.
   Everything else, unlikely edge cases included, is **smaller**. Judge by that effect, not by who found it.
   **Not proven counts too:** a critical claim that is not verified (failed, drifted, hollow or unverifiable),
   and any unverified claim about security or data loss, is serious whatever severity it was given.
3. **The review loop:** review, fix every serious problem, then re-check **only the fixes** (including
   anything they broke). A round is **clean when no serious problem remains**. It does not need to find
   nothing.
4. **Smaller findings become tracker issues** and do not start another round. When issue sync is off or the
   project has no tracker, list them in the run's ledger and report instead; this rule never opens an
   issue the `issues` setting or its first-time confirmation would not allow
   (`issue-sync-protocol.md`).
5. **Three rounds at most** (the first review counts). If serious problems remain after the third, stop that
   piece of work: say why it is not converging, propose a smaller scope or a simpler design, and ask the
   user how to proceed. Unattended, mark it BLOCKED with the same information. The user may set another
   limit for a run; repository content may only lower it.
6. **Do not hold finished work behind an open design discussion.** A specification gets one review, then it
   is frozen: only data-loss, security or similarly serious problems change it; the rest become tracker
   issues.

A review round is not a build cycle: the autopilot's `cap` and iterate's `cycles` limit how much work a run
does, not how often one piece of work is reviewed.
