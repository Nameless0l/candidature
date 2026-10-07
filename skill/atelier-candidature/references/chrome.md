# Claude in Chrome mode

Only when the browser tools of Claude in Chrome are available in this conversation. The student's own sessions are open in the browser (LinkedIn, job boards). This mode extends workflows 2 and 4 and covers application forms.

## Search everywhere

- Offers: LinkedIn Jobs, Indeed, Welcome to the Jungle, HelloWork, APEC, France Travail, company career sites. Read the date on each page. Same keep-or-drop rules as `references/offres.md`.
- Recruiters: LinkedIn people search filtered on the company, then their profiles; also the company's pages and other professional sites. Same sourcing and address rules as `references/contacts.md`.

## Act, one confirmation at a time

- Connection request: open the profile, prepare the request with `messages.linkedinNote`, ask « J'envoie la demande à <nom> ? » and click only after a yes.
- Message: the same, with `messages.linkedinMessage` or the email.
- Application form: fill the fields from the profile, attach the CV and letter PDFs made by `generer`, show a summary of what will be submitted, ask « J'envoie le formulaire ? » and submit only after a yes.
- One action per confirmation. No bulk sending, at most 10 connection requests per session: LinkedIn limits them and sanctions automation.

## Never

- type a password, create an account or log in for the student;
- accept terms or consent on their behalf (choose the most privacy-friendly option on cookie banners);
- solve a CAPTCHA: stop and ask the student to do it.

After each application sent, go to workflow 5 (Suivi).
