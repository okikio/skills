# Choose a web implementation reference

Read the entrypoint and shared quality contract first. Select a resource only
for its affected decision; this inventory is not a mandatory reading order.
Historical entrypoints are retained in Git.

| Decision | Resource |
| --- | --- |
| Choose and verify images, icons, fonts and other browser assets before adding a dependency. | [Renderer-owned icons and fonts](assets.md) |
| Find the application's shared primitives, registry, block compositions and component-specific rules before editing or adding UI. | [Component systems, primitives, styles, and assets](components.md) |
| Trace an observed failure signature to the owning renderer, request, state or resource. | [Web failure signatures and next inspections](failures.md) |
| Choose the route for a motion opportunity, an existing motion audit, coordination, or removal. | [Motion, presence, canvas, and continuous work](motion.md) |
| Verify an uncertain browser, framework or platform capability against its installed version and primary sources. | [Resolve a web-platform question](platform-research.md) |
| Apply server-first Astro pages, slots, islands, scripts and route freshness rules. | [Astro Interface Instructions](prior-delivery/astro.md) |
| Select the composition chapter for semantic regions, API shape and shared state ownership. | [Compose native framework primitives](prior-delivery/composition.md) |
| Select React component, state or lifecycle guidance for the current renderer. | [Apply React interface guidance](prior-delivery/react.md) |
| Resolve the Solid major and select the focused contract before Solid work. | [Select the Solid contract](solid/README.md) |
| Resolve the historical evaluation route to the same current version selector. | [Earlier Solid route](prior-delivery/solid.md) |
| Trace live inputs, composition, and item versus position identity. | [Keep reactive values and identity intact](solid/reactivity.md) |
| Apply Solid 1 effects, resources, stores, cleanup, and integration syntax. | [Apply Solid 1 contracts](solid/solid-1.md) |
| Apply Solid 2 split effects, async derivations, staged writes, stores, and migration. | [Apply Solid 2 contracts](solid/solid-2.md) |
| Reproduce stale reads and prove scheduling, disposal, browser, or SSR behavior. | [Verify the Solid behavior that changed](solid/verification.md) |
| Select native structure, form state, hydration or presentation guidance. | [Preserve the web interface contract](prior-delivery/web.md) |
| Choose React rules from a concrete component, state, rendering or performance issue. | [React decisions in the installed renderer](react-patterns.md) |
| Select the actual renderer and verify its lifecycle, hydration and browser capability contracts. | [Renderers, islands, SSR, and hydration](renderers.md) |
| Trace trust, sessions, resource access, browser storage and server authorization across the feature. | [Web security and connected-system trust handoffs](security.md) |
| Classify pages, apps, embedded interfaces and other browser surfaces before choosing architecture. | [Web surface classification and ownership](surfaces.md) |
| Choose the imported rule category; impact labels are qualitative, not measured guarantees. | [Sections](vercel-composition-patterns/rules/_sections.md) |
| Author a new rule with a verified contract, documented example and meaningful validation. | [Rule Title Here](vercel-composition-patterns/rules/_template.md) |
| Replace unrelated mode flags with compositions that expose the supported user flows. | [Use composition for structural variants](vercel-composition-patterns/rules/architecture-avoid-boolean-props.md) |
| Build semantic regions around one explicit context and state owner. | [Compose regions around shared state](vercel-composition-patterns/rules/architecture-compound-components.md) |
| Choose children for structure and callbacks only when the parent supplies render data. | [Compose static regions with children](vercel-composition-patterns/rules/patterns-children-over-render-props.md) |
| Expose distinct supported compositions without a matrix of loosely related flags. | [Give different workflows explicit component entrypoints](vercel-composition-patterns/rules/patterns-explicit-variants.md) |
| Use ref props only when the installed React version and consumers support them. | [React 19 ref and context choices](vercel-composition-patterns/rules/react19-no-forwardref.md) |
| Document shared state, commands and metadata without exposing implementation internals. | [Give composed regions one explicit context contract](vercel-composition-patterns/rules/state-context-interface.md) |
| Let a provider adapt an actual state owner to a narrow component contract. | [Adapt state ownership behind the component contract](vercel-composition-patterns/rules/state-decouple-implementation.md) |
| Place shared state above every region that reads or changes it. | [Lift state to the nearest shared owner](vercel-composition-patterns/rules/state-lift-state.md) |
| Choose the imported rule category; impact labels are qualitative, not measured guarantees. | [Sections](vercel-react-best-practices/rules/_sections.md) |
| Author a new rule with a verified contract, documented example and meaningful validation. | [Rule Title Here](vercel-react-best-practices/rules/_template.md) |
| Keep actual reactive inputs in effect dependencies and exclude Effect Events. | [Do Not Put Effect Events in Dependency Arrays](vercel-react-best-practices/rules/advanced-effect-event-deps.md) |
| Own a browser event subscription while its callback reads current values. | [Separate subscription identity from event behavior](vercel-react-best-practices/rules/advanced-event-handler-refs.md) |
| Separate application startup from component mount and subscription lifetimes. | [Give Application Startup One Owner](vercel-react-best-practices/rules/advanced-init-once.md) |
| Debounce a query without restarting the timer for a non-reactive callback change. | [Read Current Values in Effect Callbacks](vercel-react-best-practices/rules/advanced-use-latest.md) |
| Overlap independent route work while preserving authorization and rejection handling. | [Start independent route work without orphaned rejections](vercel-react-best-practices/rules/async-api-routes.md) |
| Avoid an unnecessary asynchronous flag read when a cheap guard already decides the branch. | [Check Cheap Conditions Before Async Flags](vercel-react-best-practices/rules/async-cheap-condition-before-await.md) |
| Skip optional remote work without moving protected reads ahead of permission checks. | [Defer Await Until Needed](vercel-react-best-practices/rules/async-defer-await.md) |
| Schedule each dependent operation from its actual prerequisite. | [Dependency-Based Parallelization](vercel-react-best-practices/rules/async-dependencies.md) |
| Start independent operations together and observe every rejection. | [Promise.all() for Independent Operations](vercel-react-best-practices/rules/async-parallel.md) |
| Stream a stable page shell around a pending data section. | [Strategic Suspense Boundaries](vercel-react-best-practices/rules/async-suspense-boundaries.md) |
| Keep dynamic imports statically discoverable without exposing private package files. | [Prefer Statically Analyzable Paths](vercel-react-best-practices/rules/bundle-analyzable-paths.md) |
| Use supported package exports and verify the resulting bundle before changing imports. | [Choose public imports using the measured dependency graph](vercel-react-best-practices/rules/bundle-barrel-imports.md) |
| Load optional behavior when enabled and release stale asynchronous results. | [Load optional modules when the feature needs them](vercel-react-best-practices/rules/bundle-conditional.md) |
| Place browser-only third-party loading behind its client, consent and failure owners. | [Defer optional third-party UI through a client owner](vercel-react-best-practices/rules/bundle-defer-third-party.md) |
| Split an optional component with the framework-correct client and SSR settings. | [Load optional heavy components on demand](vercel-react-best-practices/rules/bundle-dynamic-imports.md) |
| Preload optional code on meaningful intent while observing failures. | [Preload on a useful signal of intent](vercel-react-best-practices/rules/bundle-preload.md) |
| Choose shared data subscriptions or owned imperative event handlers with complete cleanup. | [Share an external subscription through its existing owner](vercel-react-best-practices/rules/client-event-listeners.md) |
| Validate versioned persisted data and handle unavailable storage and migration failures. | [Validate versioned preferences and retain recoverable data](vercel-react-best-practices/rules/client-localstorage-schema.md) |
| Use passive listeners only when their behavior does not cancel default input. | [Mark observation-only scroll listeners as passive](vercel-react-best-practices/rules/client-passive-event-listeners.md) |
| Choose query and mutation ownership with SWR keys, loading and failure states. | [Share requests through the installed SWR cache](vercel-react-best-practices/rules/client-swr-dedup.md) |
| Separate measured layout reads from writes and preserve complete style ownership. | [Keep layout reads and style writes in deliberate phases](vercel-react-best-practices/rules/js-batch-dom-css.md) |
| Bound a pure-function cache and define its owner and invalidation policy. | [Cache expensive pure work within a bounded owner](vercel-react-best-practices/rules/js-cache-function-results.md) |
| Avoid repeated invariant property reads in a measured hot path. | [Cache Property Access in Loops](vercel-react-best-practices/rules/js-cache-property-access.md) |
| Own a bounded preference cache with explicit read, write, invalidation and disposal. | [Give cached browser preferences one owner](vercel-react-best-practices/rules/js-cache-storage.md) |
| Combine passes only when the result and iteration semantics remain equivalent. | [Combine Multiple Array Iterations](vercel-react-best-practices/rules/js-combine-iterations.md) |
| Return once the required answer is known without changing error ordering. | [Return when the requested result is known](vercel-react-best-practices/rules/js-early-exit.md) |
| Combine mapping and filtering while preserving empty and falsy values. | [Combine mapping and filtering without changing the contract](vercel-react-best-practices/rules/js-flatmap-filter.md) |
| Reuse a pattern safely and escape user text before matching it literally. | [Reuse regex patterns without sharing mutable match state](vercel-react-best-practices/rules/js-hoist-regexp.md) |
| Build a lookup index without changing duplicate-key or missing-item behavior. | [Index repeated lookups while preserving duplicate behavior](vercel-react-best-practices/rules/js-index-maps.md) |
| Reject unequal collection lengths before a comparison that still preserves duplicates and ordering rules. | [Check lengths before comparing array contents](vercel-react-best-practices/rules/js-length-check-first.md) |
| Find an extremum without sorting and define empty-input and tie behavior. | [Find an extreme with one pass](vercel-react-best-practices/rules/js-min-max-loop.md) |
| Schedule small optional work with a cancellable idle callback and fallback. | [Schedule short optional work with cancellation](vercel-react-best-practices/rules/js-request-idle-callback.md) |
| Use a set or map for repeated membership checks when its creation cost is justified. | [Use Set/Map for O(1) Lookups](vercel-react-best-practices/rules/js-set-map-lookups.md) |
| Sort a copy without mutating props and verify comparator and runtime support. | [Sort a copy of React state or props](vercel-react-best-practices/rules/js-tosorted-immutable.md) |
| Preserve inactive UI state while respecting Activity effect cleanup and focus ownership. | [Preserve Inactive UI with Activity](vercel-react-best-practices/rules/rendering-activity.md) |
| Compare wrapper and SVG animation costs with accessible reduced-motion behavior. | [Compare SVG and wrapper animation in the real browser](vercel-react-best-practices/rules/rendering-animate-svg-wrapper.md) |
| Prevent numeric false values from appearing as visible conditional content. | [Use Explicit Conditional Rendering](vercel-react-best-practices/rules/rendering-conditional-render.md) |
| Skip offscreen browser work without treating it as virtualization. | [CSS content-visibility for Long Lists](vercel-react-best-practices/rules/rendering-content-visibility.md) |
| Share static JSX that contains no instance-specific identity. | [Hoist Static JSX Elements](vercel-react-best-practices/rules/rendering-hoist-jsx.md) |
| Keep server and initial client markup consistent before theme enhancement. | [Hydrate the same initial preference snapshot](vercel-react-best-practices/rules/rendering-hydration-no-flicker.md) |
| Use stable initial content and restrict unavoidable hydration escapes. | [Treat hydration suppression as a narrow escape hatch](vercel-react-best-practices/rules/rendering-hydration-suppress-warning.md) |
| Issue appropriate preload and connection hints from the actual rendering owner. | [Use React DOM Resource Hints](vercel-react-best-practices/rules/rendering-resource-hints.md) |
| Choose script loading order and framework placement from dependency needs. | [Use defer or async on Script Tags](vercel-react-best-practices/rules/rendering-script-defer-async.md) |
| Reduce SVG precision only after checking visual output at required sizes. | [Optimize SVG Precision](vercel-react-best-practices/rules/rendering-svg-precision.md) |
| Observe transition pending and failure state without assuming request ordering or cancellation. | [Track transition work without hiding request ownership](vercel-react-best-practices/rules/rendering-usetransition-loading.md) |
| Read current URL state at activation only when it does not affect rendered output. | [Defer State Reads to Usage Point](vercel-react-best-practices/rules/rerender-defer-reads.md) |
| Keep effect synchronization dependencies precise without hiding required inputs. | [Narrow Effect Dependencies](vercel-react-best-practices/rules/rerender-dependencies.md) |
| Calculate display values from current source state without a redundant effect. | [Calculate Derived State During Rendering](vercel-react-best-practices/rules/rerender-derived-state-no-effect.md) |
| Subscribe to the breakpoint decision instead of every viewport measurement. | [Subscribe to Derived State](vercel-react-best-practices/rules/rerender-derived-state.md) |
| Apply queued changes to current pending state without capturing an older list. | [Use Functional setState Updates](vercel-react-best-practices/rules/rerender-functional-setstate.md) |
| Initialize state with a pure calculation and choose the correct reset identity. | [Initialize owned state with a pure function](vercel-react-best-practices/rules/rerender-lazy-state-init.md) |
| Keep an unchanged default collection stable for consumers that use its identity. | [Keep non-primitive defaults stable when consumers compare identity](vercel-react-best-practices/rules/rerender-memo-with-default-value.md) |
| Skip mounting an expensive child while its data is pending. | [Extract to Memoized Components](vercel-react-best-practices/rules/rerender-memo.md) |
| Own a user command in its event handler, including pending and failure state. | [Put user-triggered work in the event path](vercel-react-best-practices/rules/rerender-move-effect-to-event.md) |
| Preserve child component identity across parent renders. | [Don't Define Components Inside Components](vercel-react-best-practices/rules/rerender-no-inline-components.md) |
| Calculate cheap primitive values directly instead of adding unnecessary memoization. | [Calculate Simple Values Directly](vercel-react-best-practices/rules/rerender-simple-expression-in-memo.md) |
| Subscribe each consumer only to the state and actions it actually needs. | [Split Combined Hook Computations](vercel-react-best-practices/rules/rerender-split-combined-hooks.md) |
| Keep direct input urgent while scheduling non-urgent result rendering. | [Schedule Non-Urgent Rendering as a Transition](vercel-react-best-practices/rules/rerender-transitions.md) |
| Defer a query and let the expensive result child skip unchanged urgent renders. | [Use useDeferredValue for Expensive Derived Renders](vercel-react-best-practices/rules/rerender-use-deferred-value.md) |
| Own visual-only pointer values, one animation frame and cleanup outside React state. | [Use useRef for Transient Values](vercel-react-best-practices/rules/rerender-use-ref-transient-values.md) |
| Schedule optional post-response work without claiming durability or leaking request secrets. | [Defer optional work with after()](vercel-react-best-practices/rules/server-after-nonblocking.md) |
| Authenticate, validate and authorize each server mutation independently. | [Authenticate Server Actions Like API Routes](vercel-react-best-practices/rules/server-auth-actions.md) |
| Bound a public-data cache and define process lifetime, freshness and invalidation. | [Bound shared caches and state their authority](vercel-react-best-practices/rules/server-cache-lru.md) |
| Use request-scoped React caching in its supported server context. | [Share work within a React server render](vercel-react-best-practices/rules/server-cache-react.md) |
| Project authorized data before considering serialized identity or payload reuse. | [Avoid redundant client data without widening disclosure](vercel-react-best-practices/rules/server-dedup-props.md) |
| Load immutable assets lazily with shared in-flight work and a retry policy. | [Reuse immutable assets without import-time work](vercel-react-best-practices/rules/server-hoist-static-io.md) |
| Keep authenticated request data local to its render instead of process-global state. | [Avoid Shared Module State for Request Data](vercel-react-best-practices/rules/server-no-shared-module-state.md) |
| Compose independent Server Component loaders without an awaited parent waterfall. | [Parallel Data Fetching with Component Composition](vercel-react-best-practices/rules/server-parallel-fetching.md) |
| Start dependent nested reads without delaying unrelated work. | [Parallel Nested Data Fetching](vercel-react-best-practices/rules/server-parallel-nested-fetching.md) |
| Send the smallest authorized serializable projection to the client. | [Send the fields the client is allowed to use](vercel-react-best-practices/rules/server-serialization.md) |
| Gesture tracking, release and cancellation; mobile browser behavior and hardware checks. | [Touch interactions](touch-interactions.md) |
| Choose browser evidence for the changed renderer, interaction or text layout. | [Web verification manual](verification.md) |
