// Loads long lists in parts. An order is a list of columns, for example
// [{ name: "created_at", ascending: false }, { name: "id", ascending: false }]. The last
// column has to be different in every row, so two rows never have the same place.

export const PAGE_SIZE = 20;

// Matches the rows after the one that `cursor` was made from. For the columns a, b and c
// that is: a comes after, or a is the same and b comes after, or a and b are the same
// and c comes after.
function getAfterFilter(order, cursor) {
  const compare = (name, operator) => `${name}.${operator}."${cursor[name]}"`;

  return order
    .map(({ name, ascending }, index) => {
      const same = order.slice(0, index).map((column) => compare(column.name, "eq"));
      return `and(${[...same, compare(name, ascending ? "gt" : "lt")].join(",")})`;
    })
    .join(",");
}

// Loads one page of the rows that `request` asks for. `options` can have a `signal` to
// stop the request, and the `cursor` that came with the page before it.
export async function getPage(request, order, { cursor = null, signal } = {}) {
  for (const { name, ascending } of order) {
    request = request.order(name, { ascending });
  }

  if (cursor) {
    // The second filter already covers the first one, but with only that one the
    // database would read the index from the top for every page.
    const [first] = order;
    request = request
      .filter(first.name, first.ascending ? "gte" : "lte", cursor[first.name])
      .or(getAfterFilter(order, cursor));
  }

  if (signal) request = request.abortSignal(signal);

  // The extra row only tells whether there is a next page.
  const { data, error } = await request.limit(PAGE_SIZE + 1);
  if (error) throw new Error(`Could not load the list: ${error.message}`);

  const items = data.slice(0, PAGE_SIZE);
  const last = items.at(-1);

  return {
    items,
    cursor: last ? Object.fromEntries(order.map(({ name }) => [name, last[name]])) : null,
    hasMore: data.length > PAGE_SIZE,
  };
}

// The first page, for the server. When `loadPage` fails, the page still opens and the
// list shows an error with a button to try again.
export async function getFirstPage(loadPage, supabase, query) {
  try {
    return await loadPage(supabase, query);
  } catch (error) {
    console.error(error.message);
    return { items: [], cursor: null, hasMore: true, failed: true };
  }
}
