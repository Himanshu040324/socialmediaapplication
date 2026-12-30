// Posts can be saved without the editor, so their HTML can contain anything.
import assert from "node:assert/strict";
import { test } from "node:test";
import { getTextFromHtml } from "@/lib/htmlText";
import { sanitizePostHtml } from "@/lib/sanitizeHtml";

const LINK_RULES = 'target="_blank" rel="noopener noreferrer nofollow"';

test("everything that the editor can make stays", () => {
  const posts = [
    "<h1>One</h1><h2>Two</h2><p>Three<br />Four</p><hr />",
    "<p><strong>a</strong><em>b</em><u>c</u><s>d</s><code>e</code></p>",
    "<ul><li><p>a</p></li></ul>",
    '<ol start="3"><li><p>a</p></li></ol>',
    "<blockquote><p>a</p></blockquote><pre><code>b &lt; c</code></pre>",
    `<p><a href="https://example.com/?a=1&amp;b=2" ${LINK_RULES}>a</a></p>`,
    `<p><a href="mailto:rose@example.com" ${LINK_RULES}>a</a></p>`,
  ];

  for (const html of posts) assert.equal(sanitizePostHtml(html), html);
});

test("scripts and other active content are removed", () => {
  const attacks = [
    "<script>alert(1)</script>",
    '<script src="https://example.com/x.js"></script>',
    "<style>body { display: none }</style>",
    '<iframe src="https://example.com"></iframe>',
    '<object data="x.swf"></object><embed src="x.swf">',
    "<svg onload=alert(1)><script>alert(1)</script></svg>",
    '<math><mi xlink:href="javascript:alert(1)"></mi></math>',
    '<img src="x" onerror="alert(1)">',
    '<form action="https://example.com"><input name="password"><button></button></form>',
    '<meta http-equiv="refresh" content="0;url=https://example.com"><base href="//example.com">',
  ];

  for (const html of attacks) assert.equal(sanitizePostHtml(html), "", html);
});

test("attributes that run code or change the look of the page are removed", () => {
  const html =
    '<p onclick="alert(1)" ONMOUSEOVER="alert(1)" style="position:fixed" class="fixed" id="x">a</p>';
  assert.equal(sanitizePostHtml(html), "<p>a</p>");

  assert.equal(
    sanitizePostHtml('<a href="https://example.com" onclick="alert(1)" style="color:red">a</a>'),
    `<a href="https://example.com" ${LINK_RULES}>a</a>`,
  );
});

test("links can only go to websites and email addresses", () => {
  const addresses = [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    " javascript:alert(1)",
    "java\nscript:alert(1)",
    "java&#x09;script:alert(1)",
    "&#106;avascript:alert(1)",
    "\u0001javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "data:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "//example.com",
    "/logout",
  ];

  for (const address of addresses) {
    assert.equal(sanitizePostHtml(`<a href="${address}">a</a>`), "a", address);
  }
  assert.equal(sanitizePostHtml("<a>a</a>"), "a");
});

test("links always open safely, whatever the post says", () => {
  assert.equal(
    sanitizePostHtml('<a href="https://example.com" target="_self" rel="opener">a</a>'),
    `<a href="https://example.com" ${LINK_RULES}>a</a>`,
  );
});

test("broken HTML can't hide anything", () => {
  const attacks = [
    "<scr<script>ipt>alert(1)</script>",
    "<<script>alert(1);//<</script>",
    '<p title="</p><script>alert(1)</script>">a',
    "<p><b><script>alert(1)",
    '<a href="https://example.com"onclick=alert(1)>a',
    "<!--><script>alert(1)</script>-->",
    "<textarea><script>alert(1)</script></textarea>",
    "<noscript><p title=\"</noscript><img src=x onerror=alert(1)>\"></noscript>",
  ];

  for (const html of attacks) {
    const clean = sanitizePostHtml(html);
    // Only tags without anything in them may be left, and the links from above.
    const rest = clean.replaceAll(` href="https://example.com" ${LINK_RULES}`, "");
    assert.doesNotMatch(rest, /<(?!\/?(p|a)>)/, `${html} became ${clean}`);
  }
});

test("tags that aren't closed are closed, so they can't change the rest of the page", () => {
  assert.equal(sanitizePostHtml("<p>a <strong>b"), "<p>a <strong>b</strong></p>");
  assert.equal(sanitizePostHtml("a</div></main>"), "a");
});

test("the short text of a post has no tags", () => {
  assert.equal(getTextFromHtml("<h1>One</h1><p>two&nbsp; <em>three</em></p>\n"), "One two three");
  assert.equal(getTextFromHtml("<p></p>"), "");
});
