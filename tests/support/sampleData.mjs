// The people and the content that every database test starts with.

const makeId = (number) => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;

// Everyone's username is the name they have here. See getUsername() for the two exceptions.
export const people = {
  admin: makeId(1),
  // Made the community "garden".
  creator: makeId(2),
  // Moderates "garden".
  moderator: makeId(3),
  // A member of "garden" who wrote the post and the comments below.
  author: makeId(4),
  // Another member of "garden".
  member: makeId(5),
  // Has an account but joined nothing.
  outsider: makeId(6),
  // Made the community "kitchen", and has nothing to do with "garden".
  neighbor: makeId(7),
  // Banned from the whole site, but still a member of "garden".
  bannedUser: makeId(8),
  // Banned from "garden" only.
  bannedMember: makeId(9),
};

export const garden = makeId(101);
export const kitchen = makeId(102);
export const gardenFlair = makeId(111);
export const kitchenFlair = makeId(112);

// In "garden", by `author`.
export const post = makeId(201);
export const removedPost = makeId(202);
export const comment = makeId(301);
export const removedComment = makeId(302);

// In "kitchen", by `neighbor`.
export const kitchenPost = makeId(203);
export const kitchenComment = makeId(303);

// Nobody can be called "admin" or "moderator".
const getUsername = (name) => (["admin", "moderator"].includes(name) ? `${name}_1` : name);

// The caller has to be a superuser, so that no rule or limit applies.
export async function addSampleData(db) {
  for (const [name, id] of Object.entries(people)) {
    await db.query(
      "insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)",
      [id, `${name}@example.com`, { username: getUsername(name) }],
    );
  }

  await db.exec(`
    update profiles set role = 'admin' where id = '${people.admin}';
    update profiles set is_banned = true, ban_reason = 'Spam' where id = '${people.bannedUser}';

    insert into communities (id, name, created_by) values
      ('${garden}', 'garden', '${people.creator}'),
      ('${kitchen}', 'kitchen', '${people.neighbor}');

    insert into community_members (community_id, user_id) values
      ('${garden}', '${people.creator}'),
      ('${garden}', '${people.moderator}'),
      ('${garden}', '${people.author}'),
      ('${garden}', '${people.member}'),
      ('${garden}', '${people.bannedUser}'),
      ('${kitchen}', '${people.neighbor}');

    insert into community_moderators (community_id, user_id, added_by) values
      ('${garden}', '${people.moderator}', '${people.creator}');

    insert into community_bans (community_id, user_id, banned_by, reason) values
      ('${garden}', '${people.bannedMember}', '${people.moderator}', 'Rude');

    insert into flairs (id, community_id, name) values
      ('${gardenFlair}', '${garden}', 'Roses'),
      ('${kitchenFlair}', '${kitchen}', 'Soups');

    insert into posts (id, community_id, author_id, title, body, is_removed) values
      ('${post}', '${garden}', '${people.author}', 'Tomatoes', 'Mine are red', false),
      ('${removedPost}', '${garden}', '${people.author}', 'Advert', 'Buy this', true),
      ('${kitchenPost}', '${kitchen}', '${people.neighbor}', 'Soup', 'Add salt', false);

    insert into comments (id, post_id, author_id, body, is_removed) values
      ('${comment}', '${post}', '${people.author}', 'They taste good', false),
      ('${removedComment}', '${post}', '${people.author}', 'Buy that', true),
      ('${kitchenComment}', '${kitchenPost}', '${people.neighbor}', 'And pepper', false);

    -- The ones about the content above.
    delete from notifications;
    delete from realtime.messages;
  `);
}
