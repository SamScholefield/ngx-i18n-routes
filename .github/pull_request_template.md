## What this changes

<!-- What is different for someone who uses the package, and why. Link the issue: "Closes #12". -->

## How it was checked

<!-- The tests you added or changed, and anything you checked by hand. Say what you did not check. -->

## Checklist

- [ ] A test fails without this change and passes with it
- [ ] `npx nx run-many -t lint test build` is green
- [ ] If the package's exports changed: the API report is updated (`npx nx run ngx-i18n-routes:api-report:update`)
- [ ] If behaviour changed: the package README says so
- [ ] Commit messages follow [Conventional Commits](../CONTRIBUTING.md#commit-messages)
