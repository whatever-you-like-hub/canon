---
'@canon/react': patch
---

Fix `TextArea`, `NumberField`, `Select`, `ComboBox`, `Checkbox`, and `RadioGroup` blocking resubmission when `invalid` is set from a submit handler (the same fix `TextField` got). `invalid` now only displays the error and no longer blocks native form submission; check the value in `onSubmit` if it must not be sent. `required` still blocks submission.
