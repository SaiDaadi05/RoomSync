# Feedback plan

How RoomSync collects feedback and what we do with it. The same plan is shown to users on the Send feedback page (`/feedback`).

## Collecting

- "Send feedback" links on Home and in Household & settings open `/feedback`.
- People pick a type (something's broken, an idea, something's confusing, translation problem, something else), write a message, and can tick "you can reply to me".
- We store the message, type, the page they came from, their language, and a link to their account. The team only sees their name and email if they ticked the box.
- The team reads everything at `/feedback/inbox`, visible only to emails listed in the `FEEDBACK_ADMIN_EMAILS` environment variable (comma-separated). Everyone else gets a 404.

## Acting on it

1. **Weekly read.** Every message is read within a week and marked Planned, Done or Won't do in the inbox.
2. **Bugs first.** Anything that stops someone from using RoomSync is fixed first, usually within days, and gets a GitHub issue.
3. **Translations.** Translation reports go to a native speaker to check; the fix ships with the next update (see TRANSLATIONS.md).
4. **Ideas and confusing spots** are grouped. The most common ones become GitHub issues on the task board.
5. **Closing the loop.** If someone allowed a reply, they get an email when their report changes something.

## Measuring

During the pilot, count messages per type each week and how many reached Done. Report it alongside the pilot summary (`/pilot`).
