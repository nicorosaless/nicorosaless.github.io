// A hashchange is either a page change (#solespace, an old /#slug link, back to home) or an anchor
// inside the current page (#fn1, #fnref1, a heading). Only the first should reset the scroll; the
// browser already scrolls to an in-page anchor on its own.
export function samePage(a, b) {
  return a.page === b.page && a.post?.slug === b.post?.slug;
}
