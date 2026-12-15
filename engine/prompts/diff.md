<PULL_REQUEST>
This audit reviews a pull request. `<REPO>` shows the BASE branch. The unified diff below is applied on top of it. Evidence for changed lines must use the NEW line numbers from the diff hunks (`+c,d`) and the new file paths.
Report:
- findings that the pull request INTRODUCES or makes worse;
- findings in files the pull request touches that remain unresolved.
If the pull request RESOLVES a problem that exists in the base branch, say so in the summary text of the closest finding, or omit it.

```diff
{{patch}}
```
</PULL_REQUEST>
