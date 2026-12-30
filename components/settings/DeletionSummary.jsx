const LIST = "mt-1 mb-4 list-disc space-y-1 pl-4";

// Says what happens before someone deletes their account.
export default function DeletionSummary({ username, isBanned }) {
  return (
    <div className="mb-5 text-[13px] leading-normal text-mv-muted">
      <h2 className="font-semibold text-mv-text">This is deleted for good</h2>
      <ul className={LIST}>
        <li>your profile, your email address and how you sign in</li>
        <li>your votes, so the scores change</li>
        <li>
          your saved posts, your joined communities, your roles as a moderator, your
          notifications and the list of people you blocked
        </li>
      </ul>

      <h2 className="font-semibold text-mv-text">This stays</h2>
      <ul className={LIST}>
        <li>
          Your posts with their images, and your comments, but without your name. If you
          don&apos;t want that, delete them first.
        </li>
        <li>
          Communities you created. Their other moderators and the admins of sma look after
          them then.
        </li>
        {isBanned && (
          <li>
            Your ban. A new account with the same email address is banned as well.
          </li>
        )}
      </ul>

      <p>
        You can&apos;t undo this
        {username && `, and nobody can use the name u/${username} again, not even you`}.
      </p>
    </div>
  );
}
