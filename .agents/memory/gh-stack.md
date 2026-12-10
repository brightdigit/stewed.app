# GitHub PR stacks: always pass --base v0.26.1101

- Stacks here are GitHub stacked-PR stacks (`gh stack`, extension github/gh-stack; API `repos/brightdigit/stewed.app/stacks`).
- `gh stack link <pr> <pr> …` (bottom to top) links existing PRs without pushing. **Without `--base` it uses the repo default branch (`main`) and rebases the bottom PR's base onto it.** Always run `gh stack link --base v0.26.1101 …`.
- A stack's base can't be changed later: `gh stack unstack <n>` (the PRs stay), fix the bottom PR's base with `gh pr edit <n> --base v0.26.1101`, then link again.
- Stack #58 (2026-12-10): #55 `makefile-dev-port` → #56 `ci-alignment`.
