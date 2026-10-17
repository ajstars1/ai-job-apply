# ai-job-apply-render

Render truthful resumes to PDF with Typst. Every bullet is checked against your fact ledger first; a resume with an unsupported claim is never typeset.

```ts
import { renderChecked, resumeFromProfile } from 'ai-job-apply-render';
const { pdf, pages, issues } = await renderChecked(profile, resumeFromProfile(profile));
```

Part of [ai-job-apply](https://github.com/ajstars1/ai-job-apply). Apache-2.0.
