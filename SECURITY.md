# Security policy

## Supported versions

Security fixes go into the latest release of `ngx-i18n-routes`.

## Reporting a vulnerability

Please do not report a security problem in a public issue.

Use GitHub's private reporting instead: on the repository's
[Security tab](https://github.com/SamScholefield/ngx-i18n-routes/security), choose
**Report a vulnerability**. Only the maintainer sees the report.

If that button is not there, open an issue that says only that you have a security report to make,
with no details, and the maintainer will get in touch.

Please include:

- the version of `ngx-i18n-routes` and of Angular;
- what an attacker can do, and what they need for it;
- the smallest example that shows it.

Please give a fix time to be released before you make the problem public.

## What is in scope

`ngx-i18n-routes` reads the URL, a stored language choice (`localStorage` or a cookie) and, on the
server, the request's `Cookie` and `Accept-Language` headers. Treat anything that lets one of those
inputs do more than select one of the configured languages, or re-spell a URL into something the
application did not define, as a vulnerability.
