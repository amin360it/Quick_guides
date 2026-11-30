// Prose for react.html chapters 8-10. Ten sections were a heading and one
// comment-only sample; samples stay verbatim.
module.exports = [
  {
    id: 'ch8-what',
    lead: `<p class="topic-desc">An effect has one job: tell something outside React what the render decided. Everything else wearing an effect is a mistake with the same shape.</p>
    <p>An effect runs after the commit, when the DOM exists and the render is finished, because that is the first moment it is safe to talk to the outside world. A timer, a socket, an IntersectionObserver, the document title, an analytics call: all of them are outside React, and all of them need to be told what just happened. Nothing else needs an effect, and the second half of the sample is the list of things that look like they do.</p>`,
    tail: `<h4 id="ch8-what-test">The test that settles it</h4>
    <p>Name the thing outside React you are synchronising with, out loud. "A timer" passes. "A websocket" passes. "The document title" passes. "Another piece of state" does not, because state deriving from state is a computation, and a computation belongs in the render, not in a second render triggered by the first.</p>
    <p>That single question resolves almost every argument about effects. It also explains why so many of them disappear in review: derived state becomes a <code>const</code>, a callback becomes an event handler, an initialisation becomes a lazy initialiser, and the component gets shorter each time.</p>`
  },
  {
    id: 'ch8-classes',
    lead: `<p class="topic-desc">Four shapes cover every legitimate effect, and they are distinguished by one thing: the dependency array.</p>
    <p>No array means run after every commit. An empty array means run once on mount. A list means run when one of those values changes, and re-run the cleanup first. The fourth is not an effect at all but a subscription to an external store, and it is the one people forget exists until they write it by hand and get it wrong.</p>`,
    tail: `<h4 id="ch8-classes-every">Why the every-render category earns its place</h4>
    <p>Running after every commit is exactly right for measurement and for logging that must observe the commit rather than the intent. It is almost never right for synchronising state, and the symptom is familiar: a render that triggers an effect that sets state that causes another render, twice in development because StrictMode runs the mount cycle twice.</p>
    <h4 id="ch8-classes-review">The rule to review against</h4>
    <p>An effect with no dependency array that calls a setter is a bug until proven otherwise, and the proof is a sentence naming the outside thing it synchronises with. An effect with a dependency array that omits a value the body reads is also a bug, and the lint rule that catches it is worth keeping on rather than silencing per line.</p>`
  },
  {
    id: 'ch8-traps',
    lead: `<p class="topic-desc">Seven patterns that look like effects, each with the rewrite that removes the effect instead of tuning it.</p>
    <p>These traps survive code review because every one of them works. The data arrives, the list resets, the count increments. What is wrong is invisible until a slow network, a StrictMode double mount or a spinner flash exposes it, and by then the effect is load-bearing and hard to remove.</p>`,
    tail: `<h4 id="ch8-traps-why">Why they keep being written</h4>
    <p>Fetching in an effect is the canonical example in almost every tutorial written before React 19, and it teaches a generation to hand-roll loading, error and cancellation states. The alternative is not more code, it is less: a cache library or the <code>use</code> hook owns the request, and the component reads the result.</p>
    <h4 id="ch8-traps-fix">The two rewrites that resolve most of them</h4>
    <p>Derive during render instead of storing in state, and key the component instead of resetting its state when an id changes. Between them they remove five of the seven. The remaining two are about ordering: an effect that sets state on mount should be a lazy initialiser, and an effect that calls a parent callback should be the event handler that caused it.</p>`
  },
  {
    id: 'ch8-cleanup',
    lead: `<p class="topic-desc">Every effect that acquires something has to release it, and the release goes in the return value.</p>
    <p>Cleanup is not a nicety for the unmount path. React runs it before the effect runs again with changed dependencies, which means a subscription that is not torn down is duplicated on every change. It also runs once immediately in a StrictMode development mount, which is the mechanism that makes a missing cleanup obvious early rather than in production.</p>`,
    tail: `<h4 id="ch8-cleanup-close">The cleanup must close over the same acquisition</h4>
    <p>Capture the handle in the effect body and close over it. Reading a ref in the cleanup is the classic leak: the cleanup for the first render clears the timer the third render created, and the first two keep running. The same mistake with a subscription leaves every previous listener attached.</p>
    <h4 id="ch8-cleanup-async">Async work needs an abort, not a flag</h4>
    <p>An "ignore this response" boolean stops the state update and leaves the request running, which costs bandwidth and leaves the server doing work nobody wants. Pass an <code>AbortController</code> signal, abort it in the cleanup, and let the fetch reject. The difference matters most on a page that changes its query on every keystroke.</p>`
  },
  {
    id: 'ch9-avoid',
    lead: `<p class="topic-desc">A ref is for a value the render does not need to see. The moment it drives output, it is state wearing the wrong hook.</p>
    <p>The temptation is understandable: a ref never causes a render, so a ref never causes a bug. That is exactly backwards. Mutation without a render is how the DOM ends up disagreeing with the React tree, and the four patterns in the sample all end there.</p>`,
    tail: `<h4 id="ch9-avoid-legit">What refs are actually for</h4>
    <p>A DOM node, a measurement taken after layout, a timer id, a previous value kept for comparison, an imperative handle exposed to a parent. The common thread is that the value is read during an event or an effect and never during render, so a change to it has nothing to render.</p>
    <p>React 19 also takes <code>ref</code> as an ordinary prop, so <code>forwardRef</code> is no longer needed for that case. The ref itself is still a mutable box, and the rule has not changed: if the render reads it, the value belongs in state.</p>`
  },
  {
    id: 'ch10-why',
    lead: `<p class="topic-desc">Context is a subscription, and the subscription is to a value - not to a name.</p>
    <p>When the provider's value changes, React re-renders the components that call the hook, and only those. The components in between are not consumers: they are passed over, not re-rendered, which is the entire reason context exists rather than passing a prop down eight levels.</p>`,
    tail: `<h4 id="ch10-why-identity">What triggers a consumer re-render</h4>
    <p>The comparison is <code>Object.is</code> on the provider's value. A primitive is stable by definition, so a theme string is free. An object literal is a new object on every provider render, so every consumer re-renders whenever the provider does, including for reasons unrelated to the value they read. That single detail causes most of the performance complaints attributed to context.</p>
    <h4 id="ch10-why-store">When a store is the better tool</h4>
    <p>High-frequency values - a mouse position, a scroll offset, an animation clock - should not go through context at all, because every consumer re-renders at that frequency. Server data belongs in a cache library, which owns invalidation and staleness in a way a context provider never will. Context is for things that change rarely and are read in many places: theme, locale, the current user, a feature-flag set.</p>`
  },
  {
    id: 'ch10-memo',
    lead: `<p class="topic-desc">The provider's value is compared by identity, so an object created in the render body re-renders every consumer on every provider render.</p>
    <p>Memoising the value is not an optimisation applied afterwards, it is the condition for context to behave as advertised. A primitive needs nothing. An object needs <code>useMemo</code> over exactly the members it contains, and the members matter more than the memo.</p>`,
    tail: `<h4 id="ch10-memo-deps">Broad and narrow dependencies are both bugs</h4>
    <p>Too broad and the memo never hits, because an unrelated value changes on most renders. Too narrow and the value goes stale, because a member changed without the memo recomputing. The second is nastier, since it produces a consumer that renders with an old value that no amount of clicking will refresh. The exhaustive-deps rule catches the narrow case, which is the one worth leaving enabled.</p>
    <h4 id="ch10-memo-compiler">React Compiler changes who writes this</h4>
    <p>With the compiler enabled, memoisation is inserted automatically and hand-written <code>useMemo</code> becomes unnecessary in most components. The requirement it cannot remove is stability: a value that genuinely changes identity on every render is still a value that invalidates every consumer. The fix is the shape of the value, not the hook around it.</p>`
  },
  {
    id: 'ch10-split',
    lead: `<p class="topic-desc">State and actions change at different rates, and one context holding both makes every dispatch-only consumer re-render with the state.</p>
    <p>An action is a function that is created once and never changes. A state value changes whenever the data does. Putting them in one object means the object changes with the state, so a row that only calls <code>signOut</code> re-renders every time the user object does. Two contexts with two providers removes the coupling without adding a store.</p>`,
    tail: `<h4 id="ch10-split-howfar">How far to split</h4>
    <p>Two is usually enough: one for state, one for actions. Split further when a single value is hot - a cart count that changes on every add - because that value alone forces its consumers to render. Every extra context is another provider in the tree and another hook to import, so split by update frequency, not by topic.</p>
    <p>Keep the providers nested in a single component and export that component rather than the two providers. Consumers should not have to know that the split exists, and it should be possible to change it later in one file.</p>`
  },
  {
    id: 'ch10-custom',
    lead: `<p class="topic-desc">A factory that returns the context and a hook that throws when the provider is missing.</p>
    <p>The typed factory exists to remove a class of boilerplate that is always written slightly differently: create the context, write the hook, check for a null value, repeat for every domain. Doing it once with a generic means the null check cannot be forgotten, because there is nowhere to forget it.</p>`,
    tail: `<h4 id="ch10-custom-throw">Throw, do not return null</h4>
    <p>A hook that returns <code>null</code> when used outside its provider moves the failure to the first property access, which is usually in a deeply nested render and reads as "cannot read properties of null". Throwing at the hook call names the missing provider and the component that used it, at the moment it happens.</p>
    <h4 id="ch10-custom-default">The default-value temptation</h4>
    <p>A default value makes the context convenient and the missing provider undetectable: the component renders with the default and quietly ignores the real provider that was forgotten further up. Reserve defaults for values that genuinely have a sensible absent state, like a theme of light. For anything with a required provider, null plus a throw is the honest signature.</p>`
  },
  {
    id: 'ch10-nested',
    lead: `<p class="topic-desc">Two failure modes bite almost everyone, and both are fixed by the same technique: make the value change only when what it carries changes.</p>
    <p>The first is an object literal in the provider, which recreates identity on every render. The second is one context carrying values that update at completely different rates, so a change to the cart re-renders every component reading the current user. Memoisation fixes the first. Splitting fixes the second, and neither fixes the other.</p>`,
    tail: `<h4 id="ch10-nested-frequency">Split by rate, not by subject</h4>
    <p>The instinct is to group by domain: an auth context, a UI context, a data context. The consequence is that everything in auth re-renders when any part of auth changes. Group by how often the value changes instead, and put the stable half - the actions, the setter, the dispatcher - in its own context so it never invalidates a consumer.</p>
    <h4 id="ch10-nested-cost">The provider stack is not free</h4>
    <p>Every provider is a component in the tree, and a deep stack of them is a deep tree that must render on the path to the consumer. It is cheap, but it is not nothing, and a component that renders a dozen providers on every keystroke has a cost that is easy to miss in a profile. Compose them once at the boundary, so the stack renders when the app renders rather than when a page does.</p>`
  }
];
