import Link from "next/link";

// A link to a post, a community or a person. Next.js loads other pages in advance as soon as
// a link to them is on the screen. The titles of these pages come from the database, so a
// list of 20 links would ask it for 20 titles that nobody may ever see.
export default function ContentLink(props) {
  return <Link prefetch={false} {...props} />;
}
