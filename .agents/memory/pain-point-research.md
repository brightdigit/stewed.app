# Pain-point research and the copy it changed

Recorded 2026-11-24.

- `.agents/research/pain-points.md` collects what developers say about simulator runtimes and disk space: 37 sources, mostly Apple Developer Forums. Reddit, Stack Overflow, Ask Different and MacRumors blocked the fetches, so they aren't covered yet.
- Quotes there came through a summarising fetch tool. **Check a quote on the live page before putting it on the site.** The site uses none yet.
- Copy it changed: the home meta description (“System Data”), the hero lede (“Xcode doesn’t clean up old beta runtimes”; moved there from the Superseded detection card when the home page was trimmed on 2026-12-09), five support FAQs (break-xcode, system-data, delete-unavailable, sudo-sip, came-back), `/help/simctl-errors#a-deleted-runtime-came-back`, `/help/runtime-status#runtimes-stewed-cant-see`, and dropping “for good” from the deleting-runtimes description.
- Limits to respect: Stewed deletes with `simctl runtime delete`, so it can't stop runtimes that come back after a restart, and it can't see or remove orphaned runtimes `simctl` doesn't list. Never imply it fixes either. It never runs as root or asks for SIP to be turned off.
- The beta-specific complaint (“old betas left after the final ships”) is rare in its own right. It shows up inside the wider “runtimes pile up” complaint, so frame it that way.
