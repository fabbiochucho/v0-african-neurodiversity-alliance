import Link from "next/link"
import { LegalPage } from "@/components/legal-page"
import { LEGAL_CONTACT_EMAIL, LEGAL_OWNER } from "@/lib/legal"
import { DPO_CLAUSE } from "@/lib/dpo"

export const metadata = {
  title: "Privacy policy | ANDA",
  description: "What ANDA collects, why, who processes it, and how to access, export or delete your data.",
}

const email = <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={`ANDA (the African Neurodiversity Alliance) is run by ${LEGAL_OWNER}. This policy explains, in plain language, what information we collect, why, who helps us process it, and the choices you have. It is designed to support applicable data-protection requirements; it doesn't claim certification under any particular law.`}
      sections={[
        {
          id: "collect",
          heading: "What we collect",
          body: (
            <>
              <ul>
                <li>
                  <strong>Your account:</strong> name, email address and sign-in details.
                </li>
                <li>
                  <strong>People you support:</strong> the profiles you create, often for a child or relative: their name,
                  strengths, what they find hard, what helps, communication and sensory notes, school context,
                  country, language and education setting.
                </li>
                <li>
                  <strong>Plans and progress:</strong> support plans, goals, strategies, check-ins, progress notes and
                  reports.
                </li>
                <li>
                  <strong>Documents you upload:</strong> existing assessments or reports. These are kept in private
                  storage that only you, and people you give access to, can open.
                </li>
                <li>
                  <strong>Support team access:</strong> who you invited, what each person may do, and when.
                </li>
                <li>
                  <strong>Settings:</strong> your display preferences (for example calm colours or larger text).
                </li>
                <li>
                  <strong>Payments:</strong> your plan, payment status and reference numbers. Card and mobile-money
                  details are handled by our payment providers and never reach us.
                </li>
                <li>
                  <strong>Things you share publicly:</strong> community posts and replies (shown with your first name), resource suggestions and ratings. Posts you save are visible only to you.
                </li>
                <li>
                  <strong>Questions for an expert:</strong> a question you send from Ask a question, and the reply. ANDA
                  staff who answer questions read it. If a reply is useful to others, it may be rewritten without any
                  personal details and added to ANDA&apos;s reviewed answers.
                </li>
                <li>
                  <strong>Your country, for local information:</strong> on Ask a question and in the AI companion, our
                  hosting provider tells us which country a visit comes from, so we can show local laws, services and
                  emergency numbers. On a first visit we also use it, with your browser&apos;s language, to show the site
                  in one of the languages we offer; the language menu changes that at any time and your choice is
                  remembered in a cookie. If you have an account, we also save that language with it, so the emails we
                  send you are written in it. We don&apos;t see or keep your IP address and don&apos;t store the country;
                  you can choose another country or none.
                </li>
                <li>
                  <strong>Activity records:</strong> a log of who viewed, changed or exported a person&apos;s records,
                  so you can see who has had access.
                </li>
              </ul>
              <p>
                We only collect what we need to provide the service. Please don&apos;t add more about a person than
                their support requires.
              </p>
            </>
          ),
        },
        {
          id: "children",
          heading: "Children and the people you support",
          body: (
            <p>
              Much of what is stored on ANDA is about children and is sensitive. Only a parent or legal guardian, or
              someone with their permission, should create a child&apos;s profile. The person who creates a profile
              controls it: they decide who joins its support team and what each member may do. For under-18s, only the
              parent or guardian can let others approve plans, manage the plan, invite people or export records.
            </p>
          ),
        },
        {
          id: "use",
          heading: "How we use it",
          body: (
            <ul>
              <li>To run your account, plans, progress tracking, reports and support team.</li>
              <li>To take payments and manage your plan.</li>
              <li>To send the emails you ask for: reports, team invitations and, if you subscribe, the weekly digest. We also send one welcome email when you join, and a check-in reminder at most once a week if you support someone and haven&apos;t logged a check-in for 7 days. Every reminder has a link to stop them, and you can turn them off or back on in your account under Privacy and your data.</li>
              <li>To keep the service secure and fix problems.</li>
            </ul>
          ),
        },
        {
          id: "ai",
          heading: "AI features",
          body: (
            <>
              <p>
                AI chat and AI-drafted plans are optional. Without your separate consent for a specific person, no
                information about them is sent to the AI.
              </p>
              <p>
                With consent, we send only their first name, their current goals, a short summary of recent check-ins
                and, when you ask for an AI-drafted plan, the support profile you wrote. Never a surname, date of birth,
                uploaded documents or reports. The AI runs on Cloudflare Workers AI, using Google&apos;s open Gemma model. We don&apos;t
                save chat conversations; we only count messages to apply daily limits. AI drafts stay marked as drafts
                until a person approves them. You can withdraw consent at any time on your{" "}
                <Link href="/account/privacy">privacy page</Link>, and it takes effect from the next message.
              </p>
            </>
          ),
        },
        {
          id: "neurafiki",
          heading: "Linking with NeuRafiki",
          body: (
            <p>
              NeuRafiki is our separate screening product, with its own account and billing. If you choose to link the
              two, NeuRafiki can send ANDA a structured summary of a screening or check-in (for example the areas
              explored and support priorities), only with your consent. Raw screening answers and private notes are
              never shared. You can unlink at any time in your account.
            </p>
          ),
        },
        {
          id: "imoye",
          heading: "ÌMÒYE, the daily-learning app",
          body: (
            <>
              <p>
                ÌMÒYE is a phone app for one learner&apos;s team (parents, teachers and caregivers). The learner is
                usually a child, and can also be an adult. It uses your ANDA account, and what the team records is
                stored with ANDA.
              </p>
              <ul>
                <li>
                  <strong>What it holds:</strong> daily reports and attendance, class updates, learning targets and
                  how much help was needed, parents&apos; checks at home, weekly actions, photos and PDFs added to a
                  report, messages between team members, and a record of who did what.
                </li>
                <li>
                  <strong>Who sees it:</strong> only the people a parent has invited to that learner&apos;s team.
                  Parents can read every chat about their child. The fee and parents&apos; private notes are seen by
                  parents only. Team members can also read the records on this website; chats stay in the app.
                </li>
                <li>
                  <strong>Records for adults:</strong> an adult can keep their own record. They agree for themselves,
                  choose who is invited and can remove anyone. Another person can hold a record for an adult only if
                  that adult has agreed or, when they cannot decide for themselves at present, their family has
                  agreed. The holder says which when the record is made; the answer is kept with the record and
                  can&apos;t be changed. In these records the owner or holder has what a parent has in a child&apos;s
                  record. The holder can give the adult their own sign-in: with it the adult reads their record, sees
                  who has access and can message the team. If a record is held about you, you can ask to see all of
                  it, or object to it, by writing to our Data Protection Officer.
                </li>
                <li>
                  <strong>Handing a record over:</strong> the person who holds a learner&apos;s record can offer it to
                  another ANDA account, for example to a young person when they turn 18, or to an adult who takes
                  over their own record. Nothing moves until the other person accepts. Then the learner, their
                  plans, reports, files and the ÌMÒYE record, with its private notes, belong to that account. The
                  person who handed it over stays on the team with full access until the new holder removes them. We
                  keep a record of who offered and who accepted.
                </li>
                <li>
                  <strong>Your ANDA record stays yours:</strong> teachers and caregivers on an ÌMÒYE team can&apos;t
                  open the learner&apos;s ANDA record. The parent who holds it can choose, in the app, to show the
                  team the approved goals of the support plan and how each is going, or the NeuRafiki screening
                  summaries saved in ANDA, or both. Both are off until that parent turns them on, they can be turned
                  off at any time, and each time a team member reads them it is recorded.
                </li>
                <li>
                  <strong>Emails and phone notifications:</strong> they say only that there is an update. They never
                  include a name or what was written. Phone notifications are sent only if you turn them on.
                </li>
                <li>
                  <strong>NeuRafiki:</strong> if you have linked your NeuRafiki account, it can show you a short
                  summary for learners whose ANDA record is yours: how many daily reports, attendance and learning
                  targets. NeuRafiki asks for it when you open its Connections page and doesn&apos;t store it.
                </li>
                <li>
                  <strong>Leaving and deleting:</strong> someone removed from a team loses access at once. Deleting a
                  learner, or the account that holds them, deletes their ÌMÒYE records and files. Reports written by
                  a teacher stay with the family if that teacher deletes their own account.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "newsletter",
          heading: "Newsletter",
          body: (
            <p>
              If you choose to subscribe, we use your name and email address to send our newsletter about ANDA and
              DiBadili Institute programmes and services, including new services we are developing and news and offers from our partners. Subscribing is a separate choice: the box is never ticked for
              you and you don&apos;t need it to use ANDA. We send it only to adult account holders, never to children,
              and we keep a record of when you subscribed and the wording you agreed to. Every newsletter has an
              unsubscribe link, and you can also unsubscribe by emailing {email}; we stop as soon as you do. We send the newsletter ourselves: we never sell your details, and we never give them to a partner or anyone else for their own marketing unless you separately agree.
            </p>
          ),
        },
        {
          id: "processors",
          heading: "Who helps us process data",
          body: (
            <>
              <p>We use these service providers, each only for the job described:</p>
              <ul>
                <li>
                  <strong>Supabase:</strong> database, sign-in and private file storage.
                </li>
                <li>
                  <strong>Vercel:</strong> hosting, plus Vercel Analytics for anonymous, aggregated page-visit counts.
                </li>
                <li>
                  <strong>Flutterwave and Paystack:</strong> payments.
                </li>
                <li>
                  <strong>Resend:</strong> sending emails.
                </li>
                <li>
                  <strong>WhoGoHost (Go54):</strong> our email mailboxes, which receive the messages and requests you send us.
                </li>
                <li>
                  <strong>Cloudflare:</strong> AI features, only as described above, and the Turnstile security
                  check on sign-up and sign-in.
                </li>
                <li>
                  <strong>Telegram:</strong> only if you use ANDA on Telegram. Your questions, the answers and your
                  Telegram chat number pass through Telegram, under Telegram&apos;s own privacy policy. We send reviewed
                  answers and expert replies there, never plans, records or reports. We use the language of your
                  Telegram app to reply in that language; we don&apos;t keep it. Unlinking (on Your account, or /stop
                  in the chat) stops it.
                </li>
                <li>
                  <strong>Expo and Google (Firebase Cloud Messaging):</strong> only if you turn on phone notifications
                  in the ÌMÒYE app. They receive your phone&apos;s notification address and a message that says only
                  that there is an update: no names and no details. Turning notifications off in the app removes the
                  address. Expo also hosts the files of the ÌMÒYE web app (the version opened in a browser). When you
                  open it, Expo sees your internet address, as any website does; your sign-in and your records go
                  straight from your browser to ANDA and never pass through Expo.
                </li>
              </ul>
              <p>
                We don&apos;t sell personal information, and we don&apos;t use it for advertising. News, research,
                books and apps on ANDA link to other websites, which have their own privacy policies.
              </p>
            </>
          ),
        },
        {
          id: "legal-basis",
          heading: "Why we're allowed to use it",
          body: (
            <ul>
              <li>
                <strong>To provide the service you signed up for:</strong> your account, profiles, plans, progress and reports.
              </li>
              <li>
                <strong>Your consent:</strong> for information about a person&apos;s health, development or support
                needs, and for AI features, linking with NeuRafiki and support-team sharing. You can withdraw it at any time.
              </li>
              <li>
                <strong>The law:</strong> keeping payment records.
              </li>
              <li>
                <strong>Keeping the service safe:</strong> preventing abuse and fixing problems.
              </li>
            </ul>
          ),
        },
        {
          id: "transfers",
          heading: "Where your data is processed",
          body: (
            <p>
              The providers listed above may store or process data outside your country, including in the United
              States and the European Union. We use providers whose data-processing terms commit them to protect it, and
              we only send each one what its job needs.
            </p>
          ),
        },
        {
          id: "cookies",
          heading: "Cookies and similar storage",
          body: (
            <>
              <p>We only use what the site needs to work:</p>
              <ul>
                <li>a sign-in cookie, so you stay signed in;</li>
                <li>Cloudflare Turnstile, a security check on the sign-up and sign-in forms that tells people from bots;</li>
                <li>your display choices, saved in your browser&apos;s local storage.</li>
              </ul>
              <p>
                Vercel Analytics counts page visits without cookies and without identifying you. We don&apos;t use
                advertising or cross-site tracking, and we don&apos;t allow other companies to track you across
                websites through our service. Because we don&apos;t track you across sites, we respond to a browser&apos;s
                &quot;Do Not Track&quot; signal in the same way as when there is no signal.
              </p>
            </>
          ),
        },
        {
          id: "security",
          heading: "Keeping it safe",
          body: (
            <p>
              Data is encrypted in transit. Database rules limit every account to its own records and to records
              shared with it through a support team. Uploaded documents sit in private storage. No system is
              perfectly secure, so please use a strong password and tell us straight away if you think your account
              has been misused.
            </p>
          ),
        },
        {
          id: "rights",
          heading: "Your choices and rights",
          body: (
            <>
              <ul>
                <li>See and correct your information at any time in your account.</li>
                <li>
                  Withdraw any consent (AI, support team access, NeuRafiki link) on your{" "}
                  <Link href="/account/privacy">privacy page</Link>.
                </li>
                <li>
                  Delete your account and its data yourself on the same page. Payment records are kept for financial
                  and legal reasons, but with your name removed.
                </li>
                <li>Unsubscribe from the weekly digest or the newsletter using the link in any of those emails.</li>
                <li>
                  Download a copy of all your data yourself, on any plan, as one file (JSON) from the{" "}
                  <Link href="/export">export page</Link>. Pro and Institutional plans can also download spreadsheets
                  (CSV).
                </li>
                <li>Ask us anything else about your data or this policy by emailing {email}.</li>
                <li>
                  If you&apos;re unhappy with how we handle your data, you can complain to the Nigeria Data Protection
                  Commission (<a href="https://ndpc.gov.ng">ndpc.gov.ng</a>) or to the data-protection authority where you
                  live. We&apos;d like the chance to put it right first, so please contact us too.
                </li>
              </ul>
            </>
          ),
        },
        {
          id: "retention",
          heading: "How long we keep it",
          body: (
            <p>
              We keep your information while your account is open. When you delete your account, we delete your
              profiles, plans, progress, reports, uploaded documents, consents, team memberships and questions you sent to an expert. Payment records
              are kept, anonymised, for as long as the law requires.
            </p>
          ),
        },
        {
          id: "dpo",
          heading: DPO_CLAUSE.heading,
          body: (
            <>
              <p>{DPO_CLAUSE.intro}</p>
              <p>{DPO_CLAUSE.lead}</p>
              <ul>
                {DPO_CLAUSE.details.map(([label, value]) => (
                  <li key={label}>
                    {label}:{" "}
                    {label === "Official Contact Email" ? (
                      <a href={`mailto:${value}`}>{value}</a>
                    ) : label === "Contact Phone Number" ? (
                      <a href={`tel:${value}`}>{value}</a>
                    ) : (
                      value
                    )}
                  </li>
                ))}
              </ul>
              <p>{DPO_CLAUSE.closing}</p>
            </>
          ),
        },
        {
          id: "changes",
          heading: "Changes and contact",
          body: (
            <p>
              If we change this policy in a way that matters, we&apos;ll update the date above and tell you in the
              app or by email. Questions or requests: {email}. ANDA is run by {LEGAL_OWNER}.
            </p>
          ),
        },
      ]}
    />
  )
}
