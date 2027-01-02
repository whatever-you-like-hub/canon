---
'@canon/react': patch
---

Fix `TextField` blocking resubmission when `invalid` is set from a submit handler (for example, a server error). `invalid` now only displays the error and no longer blocks native form submission; check the value in `onSubmit` if it must not be sent. `required`, `type`, `pattern`, and other native constraints still block submission.
