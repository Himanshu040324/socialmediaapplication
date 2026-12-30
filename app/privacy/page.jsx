import Link from "next/link";
import LegalPage from "@/components/legal/LegalPage";

export const metadata = {
  title: "Privacy Policy",
  description: "What information sma stores, who can see it and how to delete it.",
};

const COMPANIES = [
  {
    name: "Supabase",
    job: "keeps the database, the sign-in and the uploaded images.",
    policy: "https://supabase.com/privacy",
  },
  {
    name: "Vercel",
    job: "runs the website.",
    policy: "https://vercel.com/legal/privacy-notice",
  },
  {
    name: "Google",
    job: "signs you in if you choose Google, and sends our emails through Gmail. Until you add a picture of your own, your browser loads the one of your Google account from Google.",
    policy: "https://policies.google.com/privacy",
  },
  {
    name: "GitHub",
    job: "signs you in if you choose GitHub. Until you add a picture of your own, your browser loads the one of your GitHub account from GitHub.",
    policy:
      "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement",
  },
];

// Every sentence describes what the app does. Change the text and the date when
// that changes.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updatedOn="2026-12-30">
      <p>
        This page says what information sma stores, who can see it and how you can
        delete it. &quot;We&quot; means the owner of sma.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address, your username and the
          date you joined. If you use a password, only a scrambled version of it (a hash)
          is stored, not the password itself.
        </li>
        <li>
          <strong>Google or GitHub:</strong> if you sign in with one of them, the
          details they send us, such as your name, email address and profile picture.
          They don&apos;t give us your password.
        </li>
        <li>
          <strong>Your profile:</strong> the picture, banner and bio that you add.
        </li>
        <li>
          <strong>What you do in sma:</strong> your posts, comments, images and
          votes, the posts you save, the people you block, the communities you create, join
          or moderate, and the reports you send. If you are a moderator, also who made you
          one and when.
        </li>
        <li>
          <strong>Notifications:</strong> who commented on your post, replied to you
          or mentioned you, that someone upvoted your post, and that you became a moderator.
          For each one, a message without content tells your open pages to load it. It has
          the random number of your account and is deleted after about three days.
        </li>
        <li>
          <strong>Safety:</strong> bans with their reasons, and the times of your
          latest actions, which we need for the limits against spam. Of a deleted account,
          we keep the username, so that nobody else can take it. We also keep its bans,
          with a scrambled version (a hash) of the email address, so that a new account
          with that address is banned as well.
        </li>
        <li>
          <strong>Technical details:</strong> as on every website, your browser sends
          things like your IP address and browser type with each request. The companies
          that run sma for us receive these and can keep them in their logs.
        </li>
      </ul>

      <h2>What we use it for</h2>
      <p>
        We use it to sign you in, to show posts and profiles, to send emails about your
        account, such as a link to reset your password, and to stop spam and abuse.
        The app has no ads and no advertising or analytics trackers.
      </p>

      <h2>Who can see it</h2>
      <ul>
        <li>
          <strong>Everyone:</strong> your username, picture, banner, bio, karma, the
          date you joined, your posts and your comments. Treat all of this as public. Other
          people can copy it, and anyone who has the link to an image can open it.
        </li>
        <li>
          <strong>Votes:</strong> only you can see how you voted. Other people see the
          totals. When you upvote a post, its author gets a notification without your
          name.
        </li>
        <li>
          <strong>Saved posts:</strong> only you can see which posts you saved. Nobody
          gets a notification, and the app shows no totals.
        </li>
        <li>
          <strong>Blocked people:</strong> only you can see whom you blocked. They
          aren&apos;t told. You don&apos;t see their posts and comments, and you don&apos;t
          get notifications about what they write, but they can still see and answer what
          you post. Moderators still see everything in their communities, and admins
          everywhere, also from people they blocked.
        </li>
        <li>
          <strong>Joined communities:</strong> the pages show totals, not the names of
          the people behind them. Please don&apos;t rely on them staying secret.
        </li>
        <li>
          <strong>Moderators:</strong> the page of a community shows everyone who moderates
          it, and since when.
        </li>
        <li>
          <strong>The moderators of a community,</strong> which includes the person who
          created it: the bans there with their reasons, and the reports about posts and
          comments there. The app doesn&apos;t show them who sent a report, and it
          doesn&apos;t show you which moderator banned you.
        </li>
        <li>
          <strong>Admins of sma:</strong> the list of accounts with bans and their
          reasons, and all reports, also without the sender.
        </li>
        <li>
          <strong>The owner of sma:</strong> everything in the database, which
          includes email addresses, votes, saved posts, who blocked whom and who sent a
          report. The app doesn&apos;t show your email address to other people.
        </li>
      </ul>

      <h2>Cookies</h2>
      <p>
        sma uses cookies to keep you signed in, and to make signing in and resetting
        your password work. If you open the link to a post before you sign in, a cookie
        remembers that post for up to 30 minutes, so that you get there afterwards.
        Supabase can also set a cookie of its own that helps it tell people from bots.
        There are no advertising cookies.
      </p>

      <h2>Companies that help us run sma</h2>
      <ul>
        {COMPANIES.map(({ name, job, policy }) => (
          <li key={name}>
            <strong>{name}</strong> {job}{" "}
            <a href={policy} target="_blank" rel="noopener noreferrer">
              {name}&apos;s privacy policy
            </a>
          </li>
        ))}
      </ul>
      <p>They may handle your information in other countries than your own.</p>

      <h2>Deleting things</h2>
      <ul>
        <li>
          When you delete a post, its title, text, link and image are taken out of it,
          and so is your name. The comments below it stay.
        </li>
        <li>
          When you delete a comment, it is gone. If people replied to it, an empty
          &quot;[deleted]&quot; without your name stays in its place.
        </li>
        <li>
          A report keeps a copy of the post or comment it is about. That copy stays
          when you delete the original. If the report is still open then, the image
          stays as well.
        </li>
        <li>
          Posts and comments that were removed by an admin or by a moderator are hidden,
          not erased. Their text, link and image address stay available to you, to the
          moderators of the community and to admins, but not to other people. The
          title of a removed post can still appear in notifications, and an image still
          opens for anyone who already has its link.
        </li>
        <li>
          When you delete your account, we delete your profile, your email address, your
          password, your votes, your saved posts, the list of people you blocked, the
          list of communities you joined, your roles as a moderator, your notifications
          and your pictures. You are also taken off the lists of people who blocked you.
          Your posts with their images, your comments, the communities you created and
          the reports you sent stay without your name. The links of those images still
          contain the random number that your account had. If you don&apos;t want your
          posts and comments to stay, delete them first, because you can&apos;t do it
          afterwards.
        </li>
        <li>
          When you replace your picture or banner, the old file is deleted from our
          storage. An image for a post is only uploaded when you post it. If the
          connection breaks in between, a file can stay behind. Files that were replaced
          or never posted before December 30, 2026 are still there.
        </li>
        <li>
          There is no fixed time after which your information is deleted.
        </li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>
          You can change your picture, banner and bio on your profile, and delete your
          own posts and comments.
        </li>
        <li>
          Photos can contain hidden details, such as the place where they were taken.
          sma removes these from JPG, PNG and WebP pictures before uploading them. GIF
          files are uploaded as they are, and so was every picture before December 30,
          2026.
        </li>
        <li>
          You can block people on their profile or in the menu of a post or comment, and
          unblock them in the <Link href="/settings/blocked">settings</Link>. Old
          notifications about what they wrote are hidden until you unblock them.
        </li>
        <li>
          You can <Link href="/delete-account">delete your account</Link>.
        </li>
        <li>
          At the moment, you can&apos;t download your information in the app, and there is
          no contact address for this yet.
        </li>
      </ul>

      <h2>Changes to this policy</h2>
      <p>
        When this policy changes, the new version is on this page, with a new date at
        the top.
      </p>
    </LegalPage>
  );
}
