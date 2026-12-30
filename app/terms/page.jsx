import Link from "next/link";
import LegalPage from "@/components/legal/LegalPage";

export const metadata = {
  title: "Terms of Service | sma",
  description: "The rules for using sma.",
};

// Every sentence describes what the app does. Change the text and the date when
// that changes.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updatedOn="2026-12-30">
      <p>
        These are the rules for using sma. You agree to them when you create an
        account. &quot;We&quot; means the owner of sma. The{" "}
        <Link href="/privacy">Privacy Policy</Link> explains what happens with
        your information.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You need an account to use sma.</li>
        <li>
          Everyone can see your username, and you can&apos;t change it in the app
          later, so choose it with care.
        </li>
        <li>
          Keep your password to yourself. If someone else may know it, choose a new
          one in <Link href="/settings">Settings</Link>, or with{" "}
          <Link href="/forgot-password">Forgot password</Link> if you don&apos;t know
          it any more. This signs you out on your other devices.
        </li>
        <li>
          You can <Link href="/delete-account">delete your account</Link>. Your posts,
          comments and communities stay then, without your name. Nobody can use your
          username again, not even you.
        </li>
      </ul>

      <h2>What you post</h2>
      <ul>
        <li>
          What you write and upload stays yours. By posting it, you let us store it
          and show it to other people in sma. If you don&apos;t want it to stay after you
          delete your account, delete it first.
        </li>
        <li>Only post things that you are allowed to share.</li>
        <li>
          You can delete your own posts and comments. You can also change the text
          of your comments and text posts. They are then marked as edited.
        </li>
      </ul>

      <h2>What isn&apos;t allowed</h2>
      <p>Don&apos;t post:</p>
      <ul>
        <li>spam</li>
        <li>harassment or hate</li>
        <li>sexual content</li>
        <li>violent content</li>
        <li>other people&apos;s personal information</li>
      </ul>
      <p>
        Also don&apos;t use sma to break the law, to get into someone else&apos;s
        account, or to get around a ban or a limit.
      </p>

      <h2>Reports, removals and bans</h2>
      <ul>
        <li>
          A community has moderators: the person who created it, and the members that
          this person or an admin of sma chose. The page of the community shows who they
          are. Moderators can step down, and the creator and admins can take the role away.
        </li>
        <li>
          You can report a post or comment. The moderators of the community and the
          admins of sma can then check it. The app doesn&apos;t show them who sent the
          report.
        </li>
        <li>
          Moderators can remove posts and comments in their community, and ban people from
          it. Someone who is banned from a community can still read it, but can&apos;t
          post, comment, vote or join there. If the person who created the community deletes
          their account, the other moderators stay, and only admins can choose new ones.
        </li>
        <li>
          Admins can remove posts and comments everywhere, delete a community with
          everything in it, and ban an account from sma. A banned account can&apos;t
          use the app, so its owner can&apos;t change or delete its posts and comments
          either.
        </li>
        <li>
          People who are banned can still delete their account, but that doesn&apos;t end a
          ban. A new account with the same email address is banned from the same places.
        </li>
        <li>
          To keep spam out, there are limits on how often one account can post,
          comment, vote, save posts, report, block people, create communities and add
          moderators.
        </li>
      </ul>

      <h2>What to expect from sma</h2>
      <ul>
        <li>
          The posts and comments come from the people who use sma. We don&apos;t
          check them before they appear, and we don&apos;t control the websites they
          link to.
        </li>
        <li>
          sma can have mistakes, be offline, change or stop. We can&apos;t promise
          that your posts are always kept, so keep your own copy of anything
          important.
        </li>
      </ul>

      <h2>Changes to these terms</h2>
      <p>
        When these terms change, the new version is on this page, with a new date at
        the top.
      </p>
    </LegalPage>
  );
}
